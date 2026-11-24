import { NextRequest, NextResponse } from 'next/server';
import { getCachedWeeklyReport } from '@/lib/demand-forecast/weekly-report';
import { getActiveBenchmarkParts } from '@/lib/demand-forecast/roster';
import { buildWeeklyDigest, buildWeeklyEmail } from '@/lib/demand-forecast/weekly-digest';
import { weeklyDeliveryRecipients, WEEKLY_OWNER_EMAIL } from '@/lib/demand-forecast/weekly-delivery-policy';
import { isEmailConfigured, sendWeeklyDigestEmail } from '@/lib/email';
import { claimWeeklyDelivery, listUsers, setGenericCacheOrThrow } from '@/lib/db';

export const dynamic = 'force-dynamic';

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** 排程僅在核准後啟用；test=1 永遠只寄 Danny，且不占用正式投遞紀錄。 */
export async function POST(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || req.headers.get('x-cron-secret') !== cronSecret) {
    return NextResponse.json({ error: '需要 x-cron-secret' }, { status: 401 });
  }
  const force = req.nextUrl.searchParams.get('force') === '1';
  const preview = req.nextUrl.searchParams.get('preview') === '1';
  const test = req.nextUrl.searchParams.get('test') === '1';
  const enabled = process.env.WEEKLY_REPORT_EMAIL_ENABLED === 'true';
  // 尚未核准時排程完全不投遞（包含既有 webhook）。
  if (!enabled && !test && !preview) {
    return NextResponse.json({ delivered: false, reason: '等待管理者確認；每週自動寄送尚未啟用', disabled: true });
  }
  try {
    const report = await getCachedWeeklyReport();
    const activeBenchmarkCount = (await getActiveBenchmarkParts()).length;
    const siteUrl = process.env.NEXTAUTH_URL || process.env.FORECAST_BASE_URL || 'http://localhost:5280';
    const digest = buildWeeklyEmail(report, siteUrl, activeBenchmarkCount);
    const recipients = weeklyDeliveryRecipients(test ? [] : await listUsers(), test, enabled);
    if (preview) return NextResponse.json({ reportId: report.id, recipients, enabled, test, editorial: report.editorial ?? null, risk: { level: report.riskLevel, label: report.riskLabel ?? null, basis: report.riskBasis ?? null }, ...digest });
    if (!isEmailConfigured) return NextResponse.json({ delivered: false, error: 'Gmail API / SMTP 未設定' }, { status: 503 });
    if (!recipients.length) return NextResponse.json({ delivered: false, error: '沒有已核准管理者' }, { status: 422 });

    const results: Record<string, string> = {};
    const failures: string[] = [];
    const skipped: string[] = [];
    const deliver = async (
      channel: 'email' | 'webhook' | 'editorial-notice',
      identity: string,
      send: () => Promise<string>,
      subject = digest.subject,
    ) => {
      const isNotice = channel === 'editorial-notice';
      const key = `weekly-report-delivery-${test ? 'test' : 'live'}-${report.id}-${channel}-${identity}`;
      if (!await claimWeeklyDelivery(key, force && !isNotice)) {
        if (!isNotice) skipped.push(identity);
        return false;
      }

      let messageId: string | undefined;
      try {
        messageId = await send();
        if (!isNotice) results[identity] = messageId;
        // 紀錄失敗保留 sending，不自動重寄，避免結果不明時產生重複信。
        await setGenericCacheOrThrow(key, { status: 'sent', deliveredAt: new Date().toISOString(), messageId, subject });
      } catch (err) {
        failures.push(`${isNotice ? '週報內容通知' : identity}: ${err instanceof Error ? err.message : String(err)}`);
        // 僅有明確 HTTP 拒絕／SMTP 拒絕才允許下次自動重試。逾時可能已寄出。
        if (messageId === undefined && /HTTP (4|5)\d\d|EENVELOPE|EAUTH/.test(String(err))) {
          await setGenericCacheOrThrow(key, { status: 'failed', failedAt: new Date().toISOString() });
        }
      }
      return messageId !== undefined;
    };
    for (const recipient of recipients) {
      await deliver('email', recipient, () => sendWeeklyDigestEmail([recipient], digest.subject, digest.text, digest.html));
    }
    // 測試模式絕不送群組，正式模式沿用既有 webhook。
    if (!test && process.env.WEEKLY_REPORT_WEBHOOK_URL) {
      const webhookUrl = process.env.WEEKLY_REPORT_WEBHOOK_URL;
      await deliver('webhook', 'group', async () => {
        const res = await fetch(webhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: buildWeeklyDigest(report, siteUrl).text }), signal: AbortSignal.timeout(15_000) });
        if (!res.ok) throw new Error(`webhook HTTP ${res.status}`);
        return `HTTP ${res.status}`;
      });
    }
    // 週報照常投遞；內容問題另寄給 Danny，重跑排程或手動重寄也只通知一次。
    const issues = report.editorial?.issues ?? [];
    let notified: boolean | undefined;
    if (!test && issues.length > 0) {
      const reportUrl = `${siteUrl.replace(/\/$/, '')}${report.href}`;
      const subject = `【週報內容提醒】${report.date}｜自動檢查發現問題`;
      const text = `本期週報（${report.title}）的自動檢查發現以下問題：\n\n${issues.map((issue) => `- ${issue}`).join('\n')}\n\n檢視本期週報：${reportUrl}`;
      const html = `<p>本期週報（${escapeHtml(report.title)}）的自動檢查發現以下問題：</p><ul>${issues.map((issue) => `<li>${escapeHtml(issue)}</li>`).join('')}</ul><p><a href="${escapeHtml(reportUrl)}">檢視本期週報</a></p>`;
      notified = await deliver('editorial-notice', WEEKLY_OWNER_EMAIL, () =>
        sendWeeklyDigestEmail([WEEKLY_OWNER_EMAIL], subject, text, html), subject);
    }

    return NextResponse.json({ delivered: Object.keys(results).length > 0, reportId: report.id, subject: digest.subject, test, notified, results, skipped, failures, reason: skipped.length ? '已寄送或寄送結果待確認；需要人工重寄時加 force=1' : undefined }, { status: failures.length ? 502 : 200 });
  } catch (err) {
    console.error('[WeeklyDeliver] failed:', err);
    return NextResponse.json({ delivered: false, error: '週報投遞失敗，請檢查服務紀錄' }, { status: 500 });
  }
}

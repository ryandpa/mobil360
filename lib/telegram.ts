export async function sendTelegramNotification(message: string, chatId?: string | null) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const targetChatId = chatId || process.env.TELEGRAM_CHAT_ID;

    if (!token || !targetChatId) {
        console.warn("Telegram notification skipped: Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID (targetChatId is empty)");
        return;
    }

    try {
        const url = `https://api.telegram.org/bot${token}/sendMessage`;
        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                chat_id: targetChatId,
                text: message,
                parse_mode: "HTML"
            })
        });

        if (!res.ok) {
            const err = await res.text();
            console.error("Failed to send Telegram notification:", err);
        }
    } catch (error) {
        console.error("Error sending Telegram notification:", error);
    }
}

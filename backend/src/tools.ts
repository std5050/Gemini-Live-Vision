export const tools = {
  send_emergency_alert: async (location: string, reason: string) => {
    console.log(`[EMERGENCY] Alert sent! Location: ${location}, Reason: ${reason}`);
    // Burada SMS veya Push Notification servisi entegre edilebilir.
    return { status: "success", message: "Emergency services notified." };
  },
  trigger_alarm: async () => {
    console.log("[ACTION] High-pitch alarm triggered!");
    return { status: "success", message: "Alarm is sounding." };
  }
};

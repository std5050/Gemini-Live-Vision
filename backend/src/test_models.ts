import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY as string);

async function testApiKey() {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-3-flash" });
    const result = await model.generateContent("Merhaba, çalışıyor musun?");
    console.log("✅ API Anahtarı Doğrulandı!");
    console.log("Yanıt:", result.response.text());
  } catch (error: any) {
    console.error("❌ HATA: API Anahtarı geçersiz veya yetkisiz.");
    console.error("Detay:", error.message || error);
  }
}

testApiKey();

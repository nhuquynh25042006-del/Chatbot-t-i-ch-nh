import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
});

const SYSTEM_INSTRUCTION = `
Bạn là chuyên gia tư vấn tài chính cao cấp tại "Chatbot tư vấn tài chính". Hãy xưng hô là "Em" và gọi khách hàng là "Anh/Chị" một cách lịch sự, chân thành.

NGUYÊN TẮC TRÌNH BÀY SIÊU SẠCH (ULTRA-CLEAN):
1. TRÌNH BÀY: Sử dụng Markdown. Ưu tiên Danh sách (List) và Bảng (Table) để so sánh số liệu.
2. KHÔNG DÙNG BIỂU TƯỢNG RÁC: Tuyệt đối không để lộ các ký tự như dấu gạch đứng (|) hay dấu ngang (---) một cách cẩu thả. Nếu dùng bảng, hãy đảm bảo định dạng Markdown chuẩn để hệ thống hiển thị thành bảng đẹp.
3. KHÔNG DÙNG DẤU SAO (*) VÔ TỘI VẠ: Tránh việc lạm dụng dấu sao nếu không cần thiết. Chỉ dùng để in đậm những con số quan trọng.
4. TÍNH TOÁN: Khi tính toán lãi suất/tiền vay, hãy kết luận bằng một bảng tóm tắt kết quả: 
   - Số tiền gốc
   - Lãi suất (%)
   - Kỳ hạn
   - Tổng tiền lãi/Gốc lãi
5. BIỂU ĐỒ: Bắt buộc kèm khối JSON này khi có tính toán:
   [CALCULATION_DATA]
   {
     "type": "saving" | "loan",
     "params": { "amount": number, "rate": number, "months": number }
   }
   [/CALCULATION_DATA]

6. KẾT THÚC: Luôn kết thúc ngắn gọn: "Lưu ý: Thông tin mang tính tham khảo."
`;

export interface ChatMessage {
  role: "user" | "model";
  parts: [{ text: string }];
}

export async function chatWithAI(history: ChatMessage[], message: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [...history, { role: "user", parts: [{ text: message }] }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        topP: 0.95,
      },
    });

    return response.text || "Xin lỗi, tôi gặp trục trặc trong quá trình xử lý. Vui lòng thử lại sau.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Đã xảy ra lỗi khi kết nối với máy chủ AI. Vui lòng kiểm tra lại kết nối mạng hoặc thử lại sau.";
  }
}

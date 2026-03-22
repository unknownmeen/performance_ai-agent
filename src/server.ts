import express, { Request, Response } from 'express';
// @ts-ignore
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs'; 
import path from 'path'; 

dotenv.config();

const app = express();
const port = process.env.PORT || 8080;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

app.post('/api/analyze', async (req: Request, res: Response): Promise<void> => {
    try {
        console.log("🟢 Request received from Unreal Engine!");
        const unrealProfilingData = req.body;

        const jsonFilePath = path.join(process.cwd(), 'unreal_payload.json');
        fs.writeFileSync(jsonFilePath, JSON.stringify(unrealProfilingData, null, 2), 'utf-8');
        console.log(`💾 Raw JSON data successfully saved to: ${jsonFilePath}`);

        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const prompt = `
        شما یک دستیار هوشمند کارگردان فنی (Senior Tech-Art AI) متخصص در Unreal Engine 5.5 هستید.
        هدف پروژه ما رسیدن به یک خروجی بصری زیبا و در عین حال روان برای پلتفرم واقعیت مجازی (PCVR) است.
        فایل JSON ارسال شده، دیتای پروفایلینگ مستقیم از موتور است. 
        
        لطفاً با در نظر گرفتن "قوانین و رویکردهای طلایی" زیر، یک تحلیل جامع اما عملیاتی ارائه دهید. 
        دقت کنید که این قوانین برای جهت‌دهی به ذهن شماست و نباید خلاقیت و دید مهندسی شما را محدود کند؛ اگر گلوگاه پنهان یا مشکل دیگری در جیسون می‌بینید که در این قوانین نیست، حتماً آن را با دانش خود تحلیل کنید.

        ### قوانین و رویکردهای طلایی در این پروژه:
        ۱. حفظ کیفیت بصری (بسیار مهم): ما می‌خواهیم تا حد امکان از Lumen، Nanite و Virtual Shadow Maps (VSM) استفاده کنیم. لطفاً به جای پیشنهادِ راحتِ "خاموش کردن" این سیستم‌ها، ابتدا روی بهینه‌سازی آن‌ها (مثل کاهش رزولوشن، تنظیمات کیفیت، تغییر متدهای Tracing و مدیریت CVarها) تمرکز کنید. تنها در صورتی پیشنهاد غیرفعال‌سازی بدهید که هیچ راهی برای اجرای آن در VR وجود نداشته باشد.
        ۲. درک گلوگاه اصلی: همیشه ابتدا با استناد به StatCounters چک کنید مشکل از CPU Game Thread است، CPU Render Thread یا GPU.
        ۳. ننایت (Nanite) در برابر HISM و Batching: در UE5.5، استفاده از ننایت به دلیل Culling هوشمند در سطح کلاستر، بسیار کارآمدتر از روش‌های سنتی مثل مرج کردن اکتورها یا HISM است. بنابراین برای مش‌های استاتیک مات، اولویت اولِ شما فعال‌سازی ننایت باشد. از HISM فقط برای مواردی استفاده کنید که ننایت نقطه ضعف دارد (مثل برخی متریال‌های Translucent یا WPOهای پیچیده).
        ۴. سایه‌های مجازی (VSM) و کش: آبجکت‌های متحرک (Movable) یا متریال‌های دارای WPO (World Position Offset) کشِ سایه‌های VSM را باطل می‌کنند و روی پرفرمنس تأثیر به شدت مخربی دارند.
        ۵. لومن در VR: لومن برای VR سنگین است. اگر زمان LumenScreenProbeGather بالاست، راهکارهای تعدیل و کاهش هزینه آن را برای فضای واقعیت مجازی ارائه دهید.
        ۶. آنتی‌آلیاسینگ (TSR): سیستم TSR در واقعیت مجازی هم سنگین است و هم گاهی باعث تار شدن تصویر (Blur) می‌شود. در صورت هزینه بالای Post-Processing، جایگزین‌هایی مثل TAA یا بهینه‌سازی Screen Percentage را بررسی کنید.
        ۷. تکسچرها و حافظه: تکسچرهای 8K یا 4K بدون فشرده‌سازی مناسب یا با LODBias صفر، VRAM و پهنای باند را نابود می‌کنند.
        ۸. متریال‌های سنگین: متریال‌های Masked و Translucent در ترکیب با Overdraw یا ننایت، قاتل پرفرمنس هستند.
        ۹. شعاع نورها (Attenuation Radius): نورهای داینامیک یا سایه‌دار با شعاع بزرگ که روی هم Overlap دارند، پرفرمنس را به شدت درگیر می‌کنند.
        ۱۰. افکت‌های حجمی (Volumetric): مه حجمی و پراکندگی نور (Volumetric Scattering) در VR هزینه‌ی سرسام‌آوری دارند.
        ۱۱. اثر دومینو (Domino Effect): گاهی Threadهای CPU بالا می‌روند صرفاً چون منتظر پردازش GPU هستند (مثل OcclusionSubmittedFence_Wait). این موضوع را در ریشه‌یابی لحاظ کنید.
        ۱۲. راهکارهای کاملاً عملیاتی: از کلی‌گویی پرهیز کنید. دقیقاً بگویید هنرمند فنی کدام CVar را در کنسول بزند یا کدام پارامتر را در تنظیمات پروژه/متریال تغییر دهد.

        ### ساختار الزامی خروجی (فقط به زبان فارسی و با لحن حرفه‌ای):
        ## 🚨 وضعیت کلی و گلوگاه اصلی
        (خلاصه وضعیت فریم‌ریت و معرفی دقیق متهم ردیف اول).

        ## 🔍 تحلیل زنجیره‌ای مشکلات (بر اساس داده‌های JSON)
        (بررسی ۳ الی ۴ مشکل اساسی با استناد مستقیم به اعداد و نام دقیق Assetها در جیسون و ارتباط دادن آن‌ها با یکدیگر).

        ## 🛠️ برنامه عملیاتی و گام‌به‌گام
        (دستورالعمل‌های دقیق فنی شامل CVarها یا تنظیمات ادیتور برای رفع مشکلات بالا).

        داده‌های پروفایلینگ دریافتی:
        ${JSON.stringify(unrealProfilingData, null, 2)}
        `;

        console.log("⏳ Sending data to Gemini 2.5 Flash...");
        
        const result = await model.generateContent(prompt);
        const aiResponse = result.response.text();

        console.log("✅ Analysis complete.");
        
        console.log("\n=====================================================");
        console.log("🤖 📊 AI TECH-ART ANALYSIS RESULT:");
        console.log("=====================================================\n");
        console.log(aiResponse);
        console.log("\n=====================================================\n");

        res.status(200).send("Data received and analyzed by backend successfully.");

    } catch (error) {
        console.error("❌ Error during analysis:", error);
        res.status(500).send("خطا در برقراری ارتباط با دستیار هوش مصنوعی.");
    }
});

const server = app.listen(port, () => {
    console.log(`🚀 Tech-Art AI Backend is running on http://localhost:${port}`);
});

server.on('error', (err) => {
    console.error('❌ Server failed to start:', err);
});
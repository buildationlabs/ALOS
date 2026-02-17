import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function generateBriefing(userName: string, urgentCases: number, highRiskCases: number) {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = `
    Create a short, professional, and slightly urgent legal briefing for a lawyer named ${userName}.
    Context:
    - ${urgentCases} urgent matters need attention today.
    - ${highRiskCases} cases are flagged as high risk.
    
    Tone: "Big Law" professional, concise, actionable. Start with "Good afternoon, ${userName}."
    Maximum 2 sentences.
  `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    } catch (error) {
        console.error("Error generating briefing:", error);
        return `Good afternoon, ${userName}. You have ${urgentCases} urgent matters and ${highRiskCases} high risk cases requiring your attention.`;
    }
}

export async function generateRecommendation(caseTitle: string, riskFactors: string[]) {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = `
    Generate a specific, actionable legal recommendation for the case "${caseTitle}".
    Risk Factors identified: ${riskFactors.join(", ")}.

    Format:
    - Description: One sentence action item (e.g., "File motion to suppress immediately").
    - Reasoning: One sentence explanation of why this reduces risk.
    
    Return as JSON: { "description": "...", "reasoning": "..." }
   `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        // Simple parsing - in production would use more robust JSON parsing
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }
        return {
            description: "Review case file immediately",
            reasoning: "Risk factors indicate potential for missed deadlines."
        };
    } catch (error) {
        return {
            description: "Conduct comprehensive case review",
            reasoning: "Automated risk assessment flagged multiple issues."
        };
    }
}

import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import * as ops from "./operational_tools";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

/**
 * Behavior 3: Daily AI Brief
 * Summarizes firm health like a human associate.
 */
export async function generateBriefing(userName: string, documentPending: number, highRiskCases: number, escalationCount: number) {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = `
    Summarize this firm data as a managing partner morning brief.
    Associate Perspective: Concise, proactive, and "Big Law" professional.
    
    Data:
    - Documents Pending Review: ${documentPending}
    - High-Risk Cases (Flagged by Engine): ${highRiskCases}
    - Open Escalations: ${escalationCount}
    
    Instruction: Provide a brief summary. Tone: "Good afternoon, ${userName}. Systems are operational."
    Include the exact counts for: "Document Pending", "High risk cases", and "Escalations".
    Example: "Good afternoon, Adesola Joshua. Systems are operational. You have 3 items for review and 2 matters flagged as high risk cases. Include 1 Escalations."
    Maximum 2 sentences for the whole summary.
  `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    } catch (error) {
        console.error("Error generating briefing:", error);
        return `Good afternoon, ${userName}. Systems are operational. You have ${documentPending} items for review as Document Pending, ${highRiskCases} High risk cases, and ${escalationCount} Escalations.`;
    }
}

/**
 * Behavior 5: Tool-Based Natural Language Queries
 * Translates English -> SQL via specific operational tools.
 */
export async function processOperationalQuery(userInput: string) {
    const model = genAI.getGenerativeModel({
        model: "gemini-2.0-flash",
        tools: [
            {
                functionDeclarations: [
                    {
                        name: "query_matters",
                        description: "List or filter legal matters/cases.",
                        parameters: {
                            type: SchemaType.OBJECT,
                            properties: {
                                status: { type: SchemaType.STRING },
                                risk_level: { type: SchemaType.STRING, enum: ["high", "medium", "low"] }
                            }
                        }
                    },
                    {
                        name: "query_deadlines",
                        description: "Check upcoming hearings or filing deadlines.",
                        parameters: {
                            type: SchemaType.OBJECT,
                            properties: {
                                daysAhead: { type: SchemaType.NUMBER }
                            }
                        }
                    },
                    {
                        name: "query_billing",
                        description: "Overview of pending or paid invoices.",
                        parameters: {
                            type: SchemaType.OBJECT,
                            properties: {
                                status: { type: SchemaType.STRING, enum: ["pending", "paid"] }
                            }
                        }
                    }
                ]
            }
        ]
    });

    const chat = model.startChat();
    const result = await chat.sendMessage(userInput);
    const call = result.response.functionCalls()?.[0];

    if (call) {
        const { name, args } = call;
        let data;
        switch (name) {
            case "query_matters": data = await ops.query_matters(args as any); break;
            case "query_deadlines": data = await ops.query_deadlines((args as any).daysAhead); break;
            case "query_billing": data = await ops.query_billing((args as any).status); break;
        }

        // Feed the data back to LLM for a final natural language answer
        const finalResult = await chat.sendMessage([
            {
                functionResponse: {
                    name,
                    response: { data }
                }
            }
        ]);
        return finalResult.response.text();
    }

    return result.response.text();
}

/**
 * Behavior 4 Helper (Summary logic would go here or in a dedicated service)
 */
export async function summarizeDocument(text: string) {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const prompt = `
        Summarize the following legal document parts into key facts and a timeline. 
        Focus on: Dates, Parties, and Critical Deadlines. 
        Exclude: Generic legal boilerplate. 
        Tone: Legal Associate summary.
        
        DOCUMENT TEXT:
        ${text.substring(0, 15000)}
    `;

    const result = await model.generateContent(prompt);
    return result.response.text();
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
        const text = result.response.text();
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

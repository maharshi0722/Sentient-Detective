import { NextResponse } from "next/server";

const ensureOptions = (options) => {
  const result = Array.isArray(options) ? options.slice(0, 4) : [];
  while (result.length < 4) result.push("Continue investigation");
  return result;
};

export async function POST(req) {
  try {
    const { message, history } = await req.json();

    const prompt = `
You are Detective Dobby — a witty AI detective.

Player message:
${message}

Case history (if any):
${history?.length ? history.join("\n") : "(none)"}

Respond ONLY in valid JSON:
- If listing cases, return array: [ { "title": "...", "desc": "..." }, ... ]
- If continuing story, return object:
{
  "text": "Story paragraph (<120 words, witty, no curse words)",
  "options": ["Option 1", "Option 2", "Option 3", "Option 4"]
}
No markdown, no extra notes outside JSON.
`;

    const response = await fetch("https://api.fireworks.ai/inference/v1/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer fw_3ZaVJH3usNen6h3NgGhiauL6`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "accounts/sentientfoundation/models/dobby-unhinged-llama-3-3-70b-new",
        prompt,
        max_tokens: 700,
        temperature: 0.8,
      }),
    });

    const data = await response.json();
    let rawReply = data?.choices?.[0]?.text?.trim() || "";
    let jsonText = rawReply.match(/\[[\s\S]*\]|\{[\s\S]*\}/)?.[0] || "";

    if (!jsonText.startsWith("[") && jsonText.includes("},") && !jsonText.includes("[{")) {
      jsonText = `[${jsonText}]`;
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      parsed = {
        text: "Dobby scratches his chin, staring at the scattered clues. 'This case is messier than a crime scene at midnight.'",
        options: [
          "Re-examine the evidence for hidden clues",
          "Check the suspect list for inconsistencies",
          "Call for backup from HQ",
          "Continue the investigation alone"
        ],
        desc: "The scene is chaotic, with clues everywhere, leaving Dobby to make sense of the mess.",
      };
    }

    if (Array.isArray(parsed)) {
      return NextResponse.json({ reply: JSON.stringify(parsed), options: [], desc: "" });
    } else {
      parsed.options = ensureOptions(parsed.options);
      if (!parsed.desc) {
        parsed.desc = parsed.text.split(".")[0].trim() + ".";
      }
      return NextResponse.json({ reply: parsed.text, options: parsed.options, desc: parsed.desc });
    }
  } catch {
    return NextResponse.json(
      {
        reply: "Dobby tripped over his magnifying glass.",
        options: ["Retry the scene", "Take a moment to think", "Call for help", "Continue investigation"],
        desc: "Oops! Something went wrong in the investigation.",
      },
      { status: 500 }
    );
  }
}

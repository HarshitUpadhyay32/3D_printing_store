import { NextResponse } from "next/server";
import { indianPinCodeSchema } from "@/lib/validators";

const PIN_PREFIX_STATE: Record<string, { state: string; cityHint: string }> = {
  "11": { state: "Delhi", cityHint: "New Delhi" },
  "12": { state: "Haryana", cityHint: "Gurugram" },
  "13": { state: "Haryana", cityHint: "Ambala" },
  "14": { state: "Punjab", cityHint: "Ludhiana" },
  "16": { state: "Chandigarh", cityHint: "Chandigarh" },
  "20": { state: "Uttar Pradesh", cityHint: "Noida" },
  "22": { state: "Uttar Pradesh", cityHint: "Lucknow" },
  "30": { state: "Rajasthan", cityHint: "Jaipur" },
  "38": { state: "Gujarat", cityHint: "Ahmedabad" },
  "39": { state: "Gujarat", cityHint: "Surat" },
  "40": { state: "Maharashtra", cityHint: "Mumbai" },
  "41": { state: "Maharashtra", cityHint: "Pune" },
  "44": { state: "Maharashtra", cityHint: "Nagpur" },
  "45": { state: "Madhya Pradesh", cityHint: "Indore" },
  "50": { state: "Telangana", cityHint: "Hyderabad" },
  "56": { state: "Karnataka", cityHint: "Bengaluru" },
  "60": { state: "Tamil Nadu", cityHint: "Chennai" },
  "68": { state: "Kerala", cityHint: "Kochi" },
  "70": { state: "West Bengal", cityHint: "Kolkata" },
  "75": { state: "Odisha", cityHint: "Bhubaneswar" },
  "78": { state: "Assam", cityHint: "Guwahati" },
  "80": { state: "Bihar", cityHint: "Patna" },
};

const PIN_FIRST_DIGIT_STATE: Record<string, string> = {
  "1": "Delhi / North India",
  "2": "Uttar Pradesh / Uttarakhand",
  "3": "Rajasthan / Gujarat",
  "4": "Maharashtra / Madhya Pradesh",
  "5": "Karnataka / Telangana / Andhra Pradesh",
  "6": "Tamil Nadu / Kerala",
  "7": "West Bengal / East India",
  "8": "Bihar / Jharkhand",
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code") ?? "";
  const parsed = indianPinCodeSchema.safeParse(code);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter a valid 6-digit Indian PIN code." },
      { status: 400 },
    );
  }

  const pin = parsed.data;

  // Attempt live India Post lookup with tight timeout; fall back cleanly offline
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const json = (await res.json()) as Array<{
        Status?: string;
        PostOffice?: Array<{ District?: string; State?: string }>;
      }>;
      const office = json[0]?.PostOffice?.[0];
      if (json[0]?.Status === "Success" && office?.District && office?.State) {
        return NextResponse.json({
          postalCode: pin,
          city: office.District,
          state: office.State,
        });
      }
    }
  } catch {
    // Fallback below handles offline/timeout cleanly
  }

  const prefix2 = pin.slice(0, 2);
  const hint = PIN_PREFIX_STATE[prefix2];
  return NextResponse.json({
    postalCode: pin,
    city: hint?.cityHint ?? "",
    state: hint?.state ?? PIN_FIRST_DIGIT_STATE[pin[0]] ?? "",
  });
}

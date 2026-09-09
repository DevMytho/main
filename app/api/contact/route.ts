import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

// Lazy singleton: building without RESEND_API_KEY set must not throw at
// module-eval time; the key is only required when a POST actually happens.
let resend: Resend | null = null;
function getResend() {
  resend ??= new Resend(process.env.RESEND_API_KEY);
  return resend;
}

export async function POST(req: NextRequest) {
  return POST_contact(req);
}

async function POST_contact(req: NextRequest) {
  try {
    const { name, email, message } = await req.json();

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    const response = await getResend().emails.send({
      from: "Devvv<onboarding@resend.dev>",
      to: "devmytho@gmail.com",
      subject: `New Message from ${name}`,
      html: `
        <h3>You have a new message</h3>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Message:</strong> ${message}</p>
      `,
    });

    console.log(response);

    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    console.error("Server Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}


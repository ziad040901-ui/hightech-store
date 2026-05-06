import { NextRequest, NextResponse } from "next/server";
import { createUser, findUserByEmail } from "@/lib/db";
import { assertTrustedOrigin, validateRegistrationPayload } from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    assertTrustedOrigin(request);
    const { name, email, password } = validateRegistrationPayload(await request.json());

    if (findUserByEmail(email)) {
      return NextResponse.json({ message: "Cet email est deja utilise" }, { status: 409 });
    }

    const newUser = createUser(name, email, password);

    return NextResponse.json(
      {
        message: "Inscription reussie",
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Erreur serveur" },
      { status: error instanceof Error ? 400 : 500 }
    );
  }
}

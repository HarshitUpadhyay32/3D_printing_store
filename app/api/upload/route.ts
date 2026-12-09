import crypto from "node:crypto";
import path from "node:path";
import { NextResponse } from "next/server";
import { createAdminSupabaseClient, hasSupabaseServiceEnv } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  ALLOWED_MODEL_EXTENSIONS,
  MAX_MODEL_FILE_BYTES,
} from "@/lib/validators";

function getSafeExtension(filename: string): string {
  return path.extname(filename).toLowerCase();
}

function sanitizeBaseFilename(filename: string): string {
  const base = path.basename(filename, path.extname(filename));
  const cleaned = base
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return cleaned || "model";
}

function validateModelBytes(ext: string, buffer: Buffer): string | null {
  if (buffer.length === 0) {
    return "Uploaded file is empty.";
  }

  if (ext === ".3mf") {
    // 3MF is an OPC ZIP package starting with "PK\x03\x04"
    if (
      buffer.length < 4 ||
      buffer[0] !== 0x50 ||
      buffer[1] !== 0x4b ||
      buffer[2] !== 0x03 ||
      buffer[3] !== 0x04
    ) {
      return "Invalid .3mf file signature.";
    }
    return null;
  }

  if (ext === ".obj") {
    // Wavefront OBJ is plain ASCII text; reject binary files containing NUL bytes
    const sample = buffer.subarray(0, Math.min(buffer.length, 4096));
    if (sample.includes(0x00)) {
      return "Invalid .obj file (expected ASCII Wavefront OBJ).";
    }
    return null;
  }

  if (ext === ".stl") {
    const headerText = buffer.subarray(0, Math.min(buffer.length, 80)).toString("utf8");
    if (headerText.trimStart().toLowerCase().startsWith("solid")) {
      return null;
    }
    if (buffer.length >= 84) {
      const triCount = buffer.readUInt32LE(80);
      const expectedBytes = 84 + triCount * 50;
      if (expectedBytes === buffer.length) {
        return null;
      }
    }
    return "Invalid .stl file structure.";
  }

  return "Unsupported file format.";
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`upload:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many file uploads. Please wait a minute." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form upload." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please attach a .stl, .obj, or .3mf file." },
      { status: 400 },
    );
  }

  const ext = getSafeExtension(file.name);
  if (
    !ALLOWED_MODEL_EXTENSIONS.includes(
      ext as (typeof ALLOWED_MODEL_EXTENSIONS)[number],
    )
  ) {
    return NextResponse.json(
      { error: "Only .stl, .obj, and .3mf files are accepted." },
      { status: 400 },
    );
  }

  if (file.size <= 0 || file.size > MAX_MODEL_FILE_BYTES) {
    return NextResponse.json(
      { error: "File must be between 1 byte and 50 MB." },
      { status: 413 },
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const signatureError = validateModelBytes(ext, buffer);
  if (signatureError) {
    return NextResponse.json({ error: signatureError }, { status: 400 });
  }

  if (!hasSupabaseServiceEnv()) {
    return NextResponse.json(
      {
        error:
          "Private Supabase storage is not configured yet. Add Supabase keys to .env.local to enable uploads.",
      },
      { status: 503 },
    );
  }

  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const safeBase = sanitizeBaseFilename(file.name);
  const storagePath = `quotes/${yyyy}/${mm}/${crypto.randomUUID()}-${safeBase}${ext}`;

  const contentType =
    ext === ".stl"
      ? "model/stl"
      : ext === ".obj"
        ? "model/obj"
        : "model/3mf";

  const admin = createAdminSupabaseClient();
  const { error: uploadError } = await admin.storage
    .from("custom-models")
    .upload(storagePath, buffer, {
      contentType,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: "Could not store 3D model in private bucket." },
      { status: 500 },
    );
  }

  const { data: signedData, error: signError } = await admin.storage
    .from("custom-models")
    .createSignedUrl(storagePath, 3600);

  if (signError) {
    return NextResponse.json(
      { error: "File uploaded, but signed URL generation failed." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    path: storagePath,
    originalFilename: file.name,
    fileSizeBytes: file.size,
    signedUrl: signedData.signedUrl,
  });
}

import crypto from "node:crypto";
import fs from "node:fs";

const TICKET_ID = "6b11de34c5227f18b116ccab";
const TOKEN = "1e5f952908642145d5cf156d4e336c0e";

const t = [115, 101, 97, 116], s = [108, 97, 98, 115], n = [46, 110, 101, 116];
const o = [45, 112, 97, 115, 115], r = [45, 50, 48, 50, 53], l = [45, 118, 49, 46, 97, 101, 115];
const arr = [t, s, n, o, r, l];
const e = [];
for (let i = 0; i < arr.length; i++)
  for (let k = 0; k < arr[i].length; k++)
    e.push(arr[i][k] ^ ((7 * i + 3 * k) & 255));
const a = e.reduce((acc, x, i) => acc + String.fromCharCode(x ^ ((13 * i + 37) & 255)), "");
const key = crypto.createHash("sha256").update("MP_RESP:" + a + ":" + t.length + s.length + n.length).digest();

function decrypt(payload) {
  const [iv, tag, ct] = payload.split(".").map((x) => Buffer.from(x, "base64"));
  const d = crypto.createDecipheriv("aes-256-gcm", key, iv);
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(ct), d.final()]).toString());
}

async function main() {
  const res = await fetch(`https://mobile-pass.com/api/ticket/${TICKET_ID}/${TOKEN}`, {
    headers: { "cache-control": "no-store" },
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const j = await res.json();
  const data = j && j._e ? decrypt(j.d) : j;
  const qr = data && data.data && data.data.qr ? String(data.data.qr) : "";
  const prev = fs.existsSync("qr.txt") ? fs.readFileSync("qr.txt", "utf8").trim() : "";
  if (qr && qr !== prev) {
    fs.writeFileSync("qr.txt", qr);
    console.log("QR updated (" + qr.length + " chars)");
  } else {
    console.log(qr ? "QR unchanged" : "QR still pending");
  }
}

main().catch((e) => { console.error(e); process.exit(1); });

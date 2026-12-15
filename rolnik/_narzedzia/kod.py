# Kod pełnej wersji:  python rolnik/_narzedzia/kod.py "Jan Kowalski" [dni=365] [agro]   (bez „agro” = PAU Rolnik)
# Klucz prywatny: C:\praca-claude\pau-keys\pau-rolnik.pem (NIGDY do repo). Wymaga openssl (uruchamiać z Git Bash).
import sys, json, base64, subprocess, datetime, pathlib
KEY = pathlib.Path(r"C:\praca-claude\pau-keys\pau-rolnik.pem")
b64 = lambda b: base64.urlsafe_b64encode(b).decode()  # ze znakami "=", tak czyta aplikacja
if len(sys.argv) < 2: sys.exit('Podaj nazwę klienta: python kod.py "Jan Kowalski" [dni]')
dni = int(sys.argv[2]) if len(sys.argv) > 2 else 365
do = (datetime.date.today() + datetime.timedelta(days=dni)).isoformat()
msg = ("A1." if "agro" in sys.argv[3:] else "R1.") + b64(json.dumps({"n": sys.argv[1], "d": do}, ensure_ascii=False).encode())
der = subprocess.run(["openssl", "dgst", "-sha256", "-sign", str(KEY)], input=msg.encode(), stdout=subprocess.PIPE, check=True).stdout
i, rs = 2, b""  # podpis DER -> 64 bajty r||s dla WebCrypto
for _ in range(2):
    n = der[i + 1]; rs += int.from_bytes(der[i + 2:i + 2 + n], "big").to_bytes(32, "big"); i += 2 + n
print(f"{msg}.{b64(rs)}")
print(f"Wazny do {do}", file=sys.stderr)

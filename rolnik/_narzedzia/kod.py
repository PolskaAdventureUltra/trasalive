# Kod pełnej wersji:  python rolnik/_narzedzia/kod.py "Jan Kowalski" [dni=365] [agro] [id=123456]   (bez „agro” = Rolnik – PAU)
# Przy przedłużeniu podaj id z poprzedniego kodu, żeby numer gospodarstwa się nie zmienił.
# Klucz prywatny: C:\praca-claude\pau-keys\pau-rolnik.pem (NIGDY do repo). Wymaga openssl (uruchamiać z Git Bash).
import sys, json, base64, subprocess, datetime, pathlib, secrets, re
KEY = pathlib.Path(r"C:\praca-claude\pau-keys\pau-rolnik.pem")
b64 = lambda b: base64.urlsafe_b64encode(b).decode()  # ze znakami "=", tak czyta aplikacja
if len(sys.argv) < 2: sys.exit('Podaj nazwę klienta: python kod.py "Jan Kowalski" [dni]')
dni = next((int(a) for a in sys.argv[2:] if a.isdigit()), 365)
do = (datetime.date.today() + datetime.timedelta(days=dni)).isoformat()
nr = next((a[3:] for a in sys.argv[2:] if a.startswith("id=")), f"{secrets.randbelow(10**6):06d}")
if not re.fullmatch(r"\d{6}", nr): sys.exit("id musi mieć 6 cyfr")
msg = ("A1." if "agro" in sys.argv[3:] else "R1.") + b64(json.dumps({"n": sys.argv[1], "d": do, "i": nr}, ensure_ascii=False).encode())
der = subprocess.run(["openssl", "dgst", "-sha256", "-sign", str(KEY)], input=msg.encode(), stdout=subprocess.PIPE, check=True).stdout
i, rs = 2, b""  # podpis DER -> 64 bajty r||s dla WebCrypto
for _ in range(2):
    n = der[i + 1]; rs += int.from_bytes(der[i + 2:i + 2 + n], "big").to_bytes(32, "big"); i += 2 + n
print(f"{msg}.{b64(rs)}")
print(f"ID {msg[0]}-{nr}, wazny do {do}", file=sys.stderr)

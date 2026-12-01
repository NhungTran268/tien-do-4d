# Tạo PDF vector mẫu: mặt bằng nhà phố 5 × 12 m, tỉ lệ 1:100 trên khổ A3 ngang.
# Tường dày 200 mm vẽ 2 nét song song bề dày 0,5 mm; kích thước, cửa vẽ nét 0,13 mm.
import sys
PT = 72 / 25.4            # pt mỗi mm trên giấy
S = 1 / 100 * 1000 * PT   # pt mỗi mét ngoài thực tế ở 1:100
W, H = 420 * PT, 297 * PT
ox, oy = 60 * PT, 60 * PT  # góc dưới trái nhà trên giấy
def P(x, y): return f"{ox + x * S:.3f} {oy + y * S:.3f}"
walls = []  # (x1,y1,x2,y2) tim tường, dày 0.2
L, D, t = 5.0, 12.0, 0.2
# tường bao 4 phía (để hở cửa đi 0,9 m ở tường dưới, x 2..2.9)
walls += [(0, 0, 2.0, 0), (2.9, 0, L, 0), (L, 0, L, D), (L, D, 0, D), (0, D, 0, 0)]
walls += [(0, 6.0, 3.5, 6.0)]  # vách ngăn giữa, chừa lối đi 1,5 m
def faces(x1, y1, x2, y2):
    import math
    dx, dy = x2 - x1, y2 - y1; n = math.hypot(dx, dy); ux, uy = dx / n, dy / n; px, py = -uy * t / 2, ux * t / 2
    # kéo dài nửa bề dày ở hai đầu để góc kín
    ex, ey = ux * t / 2, uy * t / 2
    return [(x1 - ex + px, y1 - ey + py, x2 + ex + px, y2 + ey + py), (x1 - ex - px, y1 - ey - py, x2 + ex - px, y2 + ey - py)]
c = []
c.append("1.417 w 0 0 0 RG")  # 0,5 mm
for w in walls:
    for (a, b, cc, d) in faces(*w): c.append(f"{P(a, b)} m {P(cc, d)} l S")
c.append("0.369 w")  # 0,13 mm
# đường kích thước dưới chân nhà
c.append(f"{P(0, -1.0)} m {P(L, -1.0)} l S {P(0, -0.8)} m {P(0, -1.2)} l S {P(L, -0.8)} m {P(L, -1.2)} l S")
# cung mở cửa (đường cong) và cánh cửa
c.append(f"{P(2.0, 0.1)} m {P(2.0, 1.0)} l S")
c.append(f"{P(2.0, 1.0)} m {P(2.5, 1.0)} {P(2.9, 0.6)} {P(2.9, 0.1)} c S")
# khung tên
c.append(f"{20 * PT:.2f} {20 * PT:.2f} {380 * PT:.2f} {257 * PT:.2f} re S")
c.append("BT /F1 14 Tf 300 60 Td (MAT BANG TANG 1 - TL 1:100) Tj ET")
content = "\n".join(c).encode()
objs = [b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {W:.2f} {H:.2f}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>".encode(),
        b"<< /Length %d >>\nstream\n" % len(content) + content + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
out = b"%PDF-1.4\n"; offs = []
for i, o in enumerate(objs):
    offs.append(len(out)); out += f"{i + 1} 0 obj\n".encode() + o + b"\nendobj\n"
x = len(out)
out += f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode() + b"".join(f"{o:010d} 00000 n \n".encode() for o in offs)
out += f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{x}\n%%EOF\n".encode()
open(sys.argv[1], "wb").write(out)

"""Draw a coordinate grid over a crop of a source image, for measuring text boxes.
Usage: python3 tools/ruler.py src.png x0 y0 x1 y1 out.png [step]"""
import sys, cv2
src, x0, y0, x1, y1, out = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
step = int(sys.argv[7]) if len(sys.argv) > 7 else 25
im = cv2.imread(src)[y0:y1, x0:x1].copy()
for y in range((y0 // step + 1) * step, y1, step):
    c = (0, 0, 255) if y % 100 == 0 else (255, 160, 0)
    cv2.line(im, (0, y - y0), (im.shape[1], y - y0), c, 1)
    cv2.putText(im, str(y), (2, y - y0 - 2), cv2.FONT_HERSHEY_SIMPLEX, .38, c, 1, cv2.LINE_AA)
for x in range((x0 // 50 + 1) * 50, x1, 50):
    c = (0, 0, 255) if x % 100 == 0 else (0, 170, 0)
    cv2.line(im, (x - x0, 0), (x - x0, 8), c, 1); cv2.line(im, (x - x0, im.shape[0] - 8), (x - x0, im.shape[0]), c, 1)
    cv2.putText(im, str(x), (x - x0 + 2, 18), cv2.FONT_HERSHEY_SIMPLEX, .38, c, 1, cv2.LINE_AA)
cv2.imwrite(out, im)

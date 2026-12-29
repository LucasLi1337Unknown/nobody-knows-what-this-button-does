import { useEffect, useRef } from "react";
const { sin, cos, PI, abs } = Math,
  tau = PI * 2;
const rand = (n: number) => abs(sin(n * 441.37) * 23765) % 1;
const dark = "#11192c",
  light = "#ffdf98",
  ice = "#95ffdf";
export default function Scene({
  slots,
  bank,
  still,
}: {
  slots: number[];
  bank: number;
  still: boolean;
}) {
  const el = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = el.current!,
      c = canvas.getContext("2d")!;
    let frame = 0,
      last = -100;
    const each = (count: number, fn: (i: number) => void) => {
      for (let i = 0; i < count; i++) fn(i);
    };
    function line(col: string, w: number, ...a: number[]) {
      c.beginPath();
      for (let i = 0; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
    function poly(col: string, ...a: number[]) {
      c.beginPath();
      for (let i = 0; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
      c.fillStyle = col;
      c.fill();
    }
    function box(col: string, x: number, y: number, w: number, h: number) {
      c.fillStyle = col;
      c.fillRect(x, y, w, h);
    }
    function dot(col: string, x: number, y: number, r: number) {
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      c.fillStyle = col;
      c.fill();
    }
    function ring(col: string, x: number, y: number, r: number, w = 1) {
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
    function glow(x: number, y: number, r: number, color: string) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, color.slice(0, 7) + "00");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const [mode, moon, sky, animal, land, lens, lamp, stars, wind, film] =
      slots;
    canvas.style.filter = [
      "none",
      "none",
      "none",
      "invert(1)",
      "hue-rotate(80deg)",
      "grayscale(1)",
      "sepia(.85)",
      "hue-rotate(215deg)",
      "blur(3px)",
      "hue-rotate(140deg) contrast(1.6)",
      "saturate(.25) brightness(1.4)",
    ][lens ? lens - 50 : 0];
    canvas.style.transform =
      "scale(" +
      (lens === 51 ? -1 : 1) +
      "," +
      ((mode === 4) !== (lens === 52) ? -1 : 1) +
      ")";
    function draw(ms: number) {
      if (!still) frame = requestAnimationFrame(draw);
      if (ms - last < 40) return;
      last = ms;
      const t = ms / 1000,
        night = mode === 2 || mode === 9,
        black = mode === 9;
      const g = c.createLinearGradient(0, 0, 0, 460);
      const colors = night
        ? ["#080d24", "#303964", "#a183a5"]
        : mode === 3
          ? ["#15273f", "#526782", "#bcbba8"]
          : mode === 1
            ? ["#771837", "#ff5947", "#fff081"]
            : ["#222040", "#8d5073", "#ff9967", "#ffda91"];
      colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
      c.fillStyle = g;
      c.fillRect(0, 0, 1400, 510);
      each(175, (i) =>
        dot(
          "#fff0cf99",
          rand(i) * 1400,
          rand(i + 54) * 260,
          rand(i + 18) * 1.3 + 0.45 * sin(i + t) ** 2,
        ),
      );
      const sx = 915,
        sy = 205;
      glow(sx, sy, 330, night ? "#7793ff77" : "#ff7748bb");
      dot(moon === 12 ? "#f8493e" : night ? "#cfdff9" : "#ffe6ab", sx, sy, 99);
      if (mode === 5) dot(light, 600, 165, 53);
      if (moon === 11) {
        c.beginPath();
        c.ellipse(sx, sy, 170, 23, -0.3, 0, tau);
        c.lineWidth = 6;
        c.strokeStyle = "#ffce79";
        c.stroke();
      }
      if (moon === 13) dot(dark, sx + 4, sy - 3, 97);
      if (moon === 14)
        each(2, (i) => {
          dot(light, 750 + i * 330, 120, 32);
          dot("#744667", 764 + i * 330, 112, 29);
        });
      if (moon === 15 || moon === 17)
        each(moon === 15 ? 130 : 6, (i) => {
          let a = i * 2.4 + t * 0.26;
          dot(
            dark,
            sx + cos(a) * (126 + (i % 29)),
            sy + sin(a) * 112,
            moon === 15 ? 2 : 10,
          );
        });
      if (moon === 16 || mode === 10)
        each(6, (i) =>
          ring(
            "hsla(" + i * 54 + ",90%,72%,.6)",
            moon === 16 ? sx : 730,
            moon === 16 ? sy : 480,
            (moon === 16 ? 105 : 366) + i * 7,
            6,
          ),
        );
      if (moon === 18) {
        dot(dark, sx, sy, 48);
        dot(ice, sx + sin(t) * 23, sy, 15);
      }
      if (moon === 19)
        each(12, (i) => {
          let a = t + (i * PI) / 6;
          line(
            dark,
            3,
            sx,
            sy,
            sx + cos(a) * (i === 0 ? 94 : 16),
            sy + sin(a) * (i === 0 ? 94 : 16),
          );
        });
      if (moon === 20) {
        let x = (t * 178) % 2000;
        line(light, 5, x, 0, x + 340, 210);
        dot("#fff", x + 340, 210, 11);
      }
      if (stars) {
        let prev: number[] = [];
        each(6 + stars - 71, (i) => {
          let x = 355 + rand(i + stars * 4) * 350,
            y = 35 + rand(i + stars) * 160;
          if (i) line("#ffeabc99", 2, ...prev, x, y);
          prev = [x, y];
          dot("#fff", x, y, 4);
        });
      }
      if (mode === 6)
        each(120, (i) =>
          line("#63ffdd55", 6, i * 12, 0, i * 12, 145 + sin(i / 10 + t) * 55),
        );
      each(20, (i) => {
        let x = ((rand(i) * 1740 + t * (6 + (i % 6))) % 1740) - 290,
          y = rand(i + 201) * 240 + 70;
        poly(
          "#f9c1a324",
          x,
          y,
          x + 72,
          y - 6,
          x + 89,
          y - 11,
          x + 166,
          y - 10,
          x + 185,
          y - 4,
          x + 277,
          y,
        );
      });
      function ridge(level: number, color: string, amp: number) {
        const y = (x: number) =>
          level +
          amp *
            (0.44 * sin(x / 116 + level) +
              0.35 * cos(x / 64) +
              0.18 * sin(x / 24 + level) +
              0.1 * rand(x + level));
        let points = [0, 510];
        for (let x = 0; x <= 1400; x += 10) points.push(x, y(x));
        poly(color, ...points, 1400, 510);
        for (let x = 0; x < 1400; x += 10)
          if (y(x + 10) < y(x))
            poly("#ffbe9927", x, y(x), x + 10, y(x + 10), x - 46, y(x) + 55);
      }
      ridge(311, night ? "#38446c" : "#ac5962", 104);
      ridge(366, night ? "#20294a" : "#643d59", 73);
      if (land === 41) {
        box("#318ea7", 0, 310, 1400, 200);
        each(70, (i) =>
          box(
            "#ffdc9766",
            rand(i) * 1400,
            314 + rand(i + 9) * 164,
            55 + sin(i + t) * 20,
            2,
          ),
        );
      }
      if (land === 42 || land === 50)
        each(60, (i) => {
          let x = i * 24,
            y = 255 + rand(i) * 140;
          box(dark, x, y, land === 42 ? 23 : 2, 220);
          if (land === 42)
            each(12, (j) =>
              box(
                light,
                x + 5 + (j % 2) * 10,
                y + 8 + Math.floor(j / 2) * 15,
                4,
                5,
              ),
            );
          else dot("red", x, y, 3);
        });
      if (land === 43 || land === 49)
        each(13, (i) => {
          let x = i * 115;
          poly(
            land === 43 ? "#312c47" : "#ef9b53",
            x - 60,
            425,
            x,
            170 + rand(i) * 155,
            x + 65,
            425,
          );
        });
      if (land === 44)
        each(7, (i) => {
          let x = i * 200,
            y = 135 + sin(i + t) * 32;
          poly(dark, x, y, x + 88, y, x + 32, y + 65);
          box(ice, x, y - 3, 88, 4);
        });
      if (land === 46) {
        poly(dark, 610, 394, 725, 218, 767, 218, 890, 411);
        glow(745, 210, 125, "#ff5819");
        each(30, (i) =>
          dot(light, 744 + sin(i) * i, 215 - ((t * 100 + i * 4) % 138), 3),
        );
      }
      if (land === 47) {
        box(dark, 0, 317, 1400, 9);
        each(16, (i) => box(dark, i * 90, 325, 7, 145));
      }
      if (land === 48) ridge(238, "#b2fce655", 66);
      function pine(x: number, y: number, h: number, color: string) {
        box(color, x - h * 0.015, y - h, h * 0.03, h);
        each(6, (j) => {
          let w = h * (0.07 + j * 0.018),
            b = y - h + j * h * 0.117;
          poly(
            color,
            x,
            b,
            x + w,
            b + h * 0.28,
            x + 2,
            b + h * 0.24,
            x - w,
            b + h * 0.29,
          );
        });
      }
      each(220, (i) =>
        pine(
          i * 6.5,
          470 + 36 * sin(i / 34),
          rand(i) * 76 + 34 + (land === 45 ? 132 : 0),
          "#322941",
        ),
      );
      poly(
        dark,
        0,
        320,
        135,
        361,
        270,
        350,
        448,
        422,
        628,
        464,
        777,
        443,
        955,
        470,
        1177,
        387,
        1400,
        361,
        1400,
        510,
        0,
        510,
      );
      each(53, (i) => {
        let x = i * 28;
        pine(
          x,
          375 + 100 * sin(x / 440),
          30 + rand(i + 5) * (x < 225 || x > 1160 ? 207 : 45),
          dark,
        );
      });
      // Station trestles, cable sag, observation deck and rotating aerial.
      for (let i = 0; i < 2; i++) {
        let x = 310 + 95 * i;
        line(dark, 11, x, 258, x + (i ? 20 : -20), 403);
      }
      each(3, (i) => {
        let y = 258 + i * 46;
        line(dark, 5, 300, y, 416, y + 48);
        line(dark, 5, 416, y, 300, y + 48);
      });
      box(dark, 273, 247, 167, 14);
      box(dark, 295, 182, 124, 72);
      poly(dark, 268, 186, 312, 161, 395, 161, 441, 186);
      each(6, (i) =>
        box(
          black ? dark : i === 4 ? "#ff9050" : light,
          302 + i * 19,
          192,
          15,
          34,
        ),
      );
      if (!black) glow(356, 207, 83, "#ff76265a");
      line(dark, 5, 361, 166, 361, 58);
      line(dark, 2, 361, 69, 317, 173);
      line(dark, 2, 361, 69, 400, 173);
      each(4, (i) =>
        line(dark, 4, 334 + i * 4, 94 + i * 14, 388 - i * 4, 94 + i * 14),
      );
      dot("#ff5644", 361, 58, 5);
      glow(361, 58, 28 + sin(4 * t) * 9, "#ff4823");
      each(3, (i) => {
        c.strokeStyle = dark;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(0, 223 + i * 13);
        c.quadraticCurveTo(163, 363 + i * 18, 299, 235 + i * 8);
        c.stroke();
      });
      if (animal) {
        const x = 1470 - ((t * 37) % 1730),
          y = 130 + 30 * sin(t);
        const whale = (x: number, y: number) => {
          poly(
            dark,
            x,
            y,
            x + 10,
            y - 14,
            x + 53,
            y - 20,
            x + 125,
            y,
            x + 155,
            y - 23,
            x + 149,
            y,
            x + 158,
            y + 16,
            x + 126,
            y + 6,
            x + 58,
            y + 24,
            x + 24,
            y + 20,
          );
          dot(light, x + 16, y, 3);
          poly(dark, x + 45, y + 8, x + 93, y + 38, x + 68, y + 4);
        };
        if (animal === 31 || animal === 40) {
          whale(x, y);
          if (animal === 40) whale(x + 138, y + 57);
        }
        if (animal === 32 || animal === 39)
          each(16, (i) => {
            let a = x + i * 14,
              b = y + abs(i - 8) * 7;
            line(
              dark,
              animal === 32 ? 3 : 8,
              a - 10,
              b + 8 * sin(t * 6 + i),
              a,
              b,
              a + 10,
              b + 8 * sin(t * 6 + i),
            );
          });
        if (animal === 33)
          poly("#fff", x, y, x + 110, y - 40, x + 57, y + 11, x + 43, y - 3);
        if (animal === 34) {
          dot("#ee4834", x, y, 40);
          box(dark, x - 8, y + 44, 16, 14);
        }
        if (animal === 35) {
          poly("#aaffc455", x - 34, y, x + 34, y, x + 146, 430, x - 146, 430);
          dot(dark, x, y - 10, 25);
          box(ice, x - 56, y, 112, 8);
        }
        if (animal === 36)
          each(7, (i) => {
            box(dark, x + 65 * i, y, 61, 30);
            box(light, x + 65 * i + 4, y + 6, 45, 10);
          });
        if (animal === 37) {
          c.fillStyle = dark;
          c.beginPath();
          c.ellipse(x, y, 97, 35, 0, 0, tau);
          c.fill();
          box(dark, x - 25, y + 28, 50, 20);
        }
        if (animal === 38) {
          line(light, 2, x, y, 710, 460);
          poly("#f65240", x, y - 42, x + 32, y, x, y + 41, x - 32, y);
        }
      }
      if (lamp)
        each(lamp === 61 ? 1 : lamp === 70 ? 2 : 40, (i) => {
          let x = i * 36,
            y = 358;
          switch (lamp) {
            case 61:
            case 70:
              poly(
                "#fff5af66",
                360,
                200,
                830,
                110 + sin(t + i * 3) * 112,
                830,
                226 + sin(t + i * 3) * 112,
              );
              break;
            case 62:
              dot(ice, x, 290 + sin(i + t) * 42, 4);
              break;
            case 63:
              box(light, x, 410, 18, 5);
              break;
            case 64:
              box(
                light,
                1400 - ((t * 60) % 1500) + i * 3,
                350 + sin(i / 12) * 22,
                4,
                6,
              );
              break;
            case 65:
              box(light, 888, i * 12, 56, 3);
              break;
            case 66:
              glow(x, y, 30, "#ff231c");
              break;
            case 67:
              line("#ff467b", 2, x, 454, x + 24, 285);
              break;
            case 68:
              glow(620, 420 - ((t * 88) % 420), 90, "#ff3322");
              break;
            case 69:
              box(light, rand(i) * 1400, rand(i + 3) * 108 + 350, 8, 12);
          }
        });
      if (mode === 7) each(8, (i) => glow(i * 205, 360, 300, "#fff6e79f"));
      if (mode === 9) box("#05051fc9", 0, 0, 1400, 510);
      if (mode === 3 || mode === 8 || sky) {
        if (sky === 28 && sin(t * 3) > 0.94)
          line(light, 5, 732, 0, 662, 158, 741, 121, 632, 346);
        each(160, (i) => {
          const x = rand(i + 431) * 1400 + sin(t + i) * 15,
            y =
              (rand(i) * 530 +
                t * (sky === 24 || sky === 27 ? -50 : sky === 21 ? 33 : 265) +
                530000) %
              530;
          if (!sky || sky === 26 || sky === 30)
            line(
              sky === 26 ? "#adff55" : sky === 30 ? light : "#daeaff99",
              2,
              x,
              y,
              x - 7,
              y + 19,
            );
          else if (sky === 27) ring(ice, x, y, 4 + (i % 10));
          else if (sky === 29) box("hsl(" + i * 39 + ",80%,70%)", x, y, 9, 4);
          else
            dot(
              [
                "white",
                "#322d42",
                "#ff90b7",
                "#ff7937",
                "#cbffff",
                "#acf",
                ice,
                "#cde",
              ][sky - 21],
              x,
              y,
              sky === 25 ? 6 : 3,
            );
          if (mode === 8) glow(x, y, 13, "#fff383bb");
        });
      }
      if (wind)
        each(64, (i) => {
          let a = t + i * 4,
            b = rand(i) * 510,
            x = (t * 141 + i * 121) % 1400;
          switch (wind) {
            case 81:
              x = 1400 - x;
              break;
            case 82:
              x = 700 + cos(a) * i * 7;
              b = 245 + sin(a) * i * 4;
              break;
            case 83:
              x = 700 + ((cos(i) * t * 120) % 710);
              b = 250 + ((sin(i) * t * 50) % 245);
              break;
            case 84:
              x = i * 22;
              b = 311;
              break;
            case 85:
              b = 130 + sin(x / 220 + t) * 50;
              break;
            case 86:
              x = 710 + sin(a) * b;
              break;
            case 87:
              x = 200 * (i % 7);
              b = 510 - ((t * 75) % 510);
              break;
            case 88:
              b = abs((x % 250) - 125) + 180;
              break;
            case 89:
              b = 250 + sin(i / 8 + t) * 120;
              x = i * 22;
          }
          line(
            wind === 85 ? light : "#e8ffff99",
            2,
            x,
            b,
            x + (wind === 87 ? 3 : 34),
            b + sin(a) * 6,
          );
        });
      if (film)
        switch (film) {
          case 91:
            each(100, (i) => box("#06081666", 0, i * 6, 1400, 2));
            break;
          case 92:
            ring(dark, 700, 250, 590, 710);
            break;
          case 93:
            each(13, (i) =>
              line(
                "#fff9",
                1,
                700,
                230,
                700 + sin(i) * 132,
                230 + cos(i) * 180,
                700 + sin(i) * 251,
                230 + cos(i) * 244,
              ),
            );
            break;
          case 94:
            ring(ice, 700, 250, 77);
            line(ice, 2, 510, 250, 890, 250);
            line(ice, 2, 700, 60, 700, 440);
            break;
          case 95:
            box(dark, 0, 0, 1400, 84);
            box(dark, 0, 426, 1400, 84);
            break;
          case 96:
            each(60, (i) =>
              line(
                light,
                2,
                700 + sin((i * tau) / 60) * 220,
                250 + cos((i * tau) / 60) * 220,
                700 + sin((i * tau) / 60) * 234,
                250 + cos((i * tau) / 60) * 234,
              ),
            );
            break;
          case 97:
            each(28, (i) => {
              box("#fff5", 50 * i, 0, 1, 510);
              box("#fff5", 0, i * 50, 1400, 1);
            });
            break;
          case 98:
            poly(
              "#00ff8255",
              700,
              250,
              700 + cos(t) * 710,
              250 + sin(t) * 710,
              700 + cos(t + 0.4) * 710,
              250 + sin(t + 0.4) * 710,
            );
            break;
          case 99:
            each(88, (i) =>
              line(
                ice,
                1,
                rand(i) * 1400,
                rand(i + 1) * 510,
                rand(i + 2) * 1400,
                rand(i + 3) * 510,
              ),
            );
            break;
          case 100:
            each(1800, (i) =>
              box("#fff7", rand(i + t) * 1400, rand(i - t) * 510, 7, 3),
            );
        }
      slots.slice(10).forEach((id, j) => {
        if (!id) return;
        each(16, (i) => {
          let a = t * (1 + j * 0.055) + (i * tau) / 16,
            b = (t * 0.18 + i / 16) % 1,
            x = 700,
            y = 235;
          switch (id % 10) {
            case 1:
              x += cos(a) * 310;
              y += sin(a) * 135;
              break;
            case 2:
              x += sin(i * 19) * 350;
              y = b * 510;
              break;
            case 3:
              x = 300 + i * 50;
              y += sin(a * 2) * 92;
              break;
            case 4:
              x += b * sin(i) * 400;
              y = 435 - b * (1 - b) * 1320;
              break;
            case 5:
              x = i * 90;
              y = 390 + sin(a) * 51;
              break;
            case 6:
              x += sin(t) * i * 22;
              y = 50 + i * 18 * cos(sin(t));
              break;
            case 7:
              x += sin(a * 3) * 240;
              y += cos(a * 5) * 142;
              break;
            case 8:
              x += cos(a * 3) * i * 24;
              y += sin(a * 3) * i * 13;
              break;
            case 9:
              x += cos(i) * abs(b - 0.5) * 510;
              y = b * 490;
              break;
            case 0:
              x += sin(i) * b * 850;
              y += cos(i) * b * 371;
          }
          const col = "hsl(" + (j * 39 + 38) + ",95%,79%)";
          switch (j) {
            case 0:
              poly(col, x - 9, y, x, y - 16, x + 9, y, x, y + 16);
              break;
            case 1:
              line(col, 4, x - 14, y - 9, x, y, x + 14, y - 9);
              break;
            case 2:
              box(col, x - 11, y - 7, 22, 14);
              line(dark, 1, x - 11, y - 7, x, y, x + 11, y - 7);
              break;
            case 3:
              each(6, (k) =>
                line(
                  col,
                  2,
                  x,
                  y,
                  x + cos((k * PI) / 3) * 13,
                  y + sin((k * PI) / 3) * 13,
                ),
              );
              break;
            case 4:
              glow(x, y, 19, "#99ff76");
              break;
            case 5:
              line(col, 3, x, y, x + cos(a) * 20, y + sin(a) * 20);
              break;
            case 6:
              line(
                col,
                5,
                x - 8,
                y - 9,
                x - 8,
                y + 8,
                x + 8,
                y + 8,
                x + 8,
                y - 9,
              );
              break;
            case 7:
              dot("#19122e", x, y, 12);
              break;
            case 8:
              ring(col, x, y, 7 + sin(a) * 5, 3);
              break;
            case 9:
              dot(col, x, y, 10);
              line(col, 5, x - 4, y, x - 7, y - 23);
              line(col, 5, x + 4, y, x + 7, y - 23);
          }
        });
      });
      if (bank >= 10) {
        c.globalCompositeOperation = "color";
        box("hsla(" + bank * 53 + ",80%,60%,.58)", 0, 0, 1400, 510);
        c.globalCompositeOperation = "source-over";
      }
    }
    draw(0);
    return () => cancelAnimationFrame(frame);
  }, [slots.join(), bank, still]);
  return (
    <canvas
      aria-label="Live view of the mountain relay"
      ref={el}
      width="1400"
      height="510"
    />
  );
}

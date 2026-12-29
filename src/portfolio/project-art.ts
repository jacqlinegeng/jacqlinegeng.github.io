// Each character is a single pixel. The palette is shared by the PC and the label prints.
const ink = {
  x: "#242034", w: "#fffbf0", g: "#acabc7", p: "#b3a1ff", v: "#7053c1",
  b: "#5caaf0", m: "#78ead3", r: "#ff869a", y: "#ffd67c", o: "#e8864d",
};

const prints = {
  pc: [
    "...xxxxxxxxxxxxxxxxxx...",
    "..xwwwwwwwwwwwwwwwwwwx..",
    "..xwppppppppppppppppgx..",
    "..xwpxxxxxxxxxxxxxxpgx..",
    "..xwpxxxxxxxxxxxxxxpgx..",
    "..xwpxxxwwxxxxwwxxxpgx..",
    "..xwpxxxwwxxxxwwxxxpgx..",
    "..xwpxxxwwxxxxwwxxxpgx..",
    "..xwpxxxxxxxxxxxxxxpgx..",
    "..xwpxrrxxwxxwxxrrxpgx..",
    "..xwpxxxxxxwwxxxxxxpgx..",
    "..xwpxxxxxxxxxxxxxxpgx..",
    "..xwppppppppppppppppgx..",
    "..xwppvvvvpppppppmmvgx..",
    "..xggggggggggggggggggx..",
    "...xxxxxxxxxxxxxxxxxx...",
    ".....xvvvvvvvvvvvvx.....",
    "..xxxxxxxxxxxxxxxxxxxx..",
    ".xwwwwwwwwwwwwwwwwwwwwx.",
    ".xwpvpvpvpvpvpvpvpvpvgx.",
    "xwpvpvppppppppppvpvpvvgx",
    "xggggggggggggggggggggggx",
    ".xxxxxxxxxxxxxxxxxxxxxx.",
  ],
  cyberdeck: [
    "......ppp......",
    "....ppw........",
    "...ppw.....w...",
    "..ppw.....www..",
    "..ppw......w...",
    ".vppw..........",
    ".vppp.......p..",
    ".vpppw.........",
    "..vppppw.....p.",
    "..vvpppppwwwp..",
    "...vvppppppp...",
    ".....vvvvv.....",
  ],
  "kri-dashboard": [
    "..........www.",
    "...........ww.",
    ".....w....w.w.",
    "....w.w..w....",
    "...w...ww..mm.",
    "..w........mm.",
    ".w...mm....mm.",
    ".....mm.bb.mm.",
    "..bb.mm.bb.mm.",
    "..bb.mm.bb.mm.",
    "..............",
    ".wwwwwwwwwwww.",
  ],
  hcdi: [
    "......xx.....",
    ".....xyox....",
    "....xyyyox...",
    "...xywwyyox..",
    "..xywrrwyoyx.",
    ".xywrrrrwyox.",
    "xywrrrrrrwox.",
    "xwrrwwrrrrwx.",
    ".xwwwxxrrwx..",
    "..xxx..xwx...",
    "........x....",
  ],
  genesis: [
    "......w......",
    "..p...w...p..",
    "...p.www.p...",
    "....pwwwp....",
    "...pwwwwwp...",
    "..wwwpppwww..",
    "wwwwwpxpwwwww",
    "..wwwpppwww..",
    "...pwwwwwp...",
    "....pwwwp....",
    "...p.www.p...",
    "..p...w...p..",
    "......w......",
  ],
  vestibull: [
    ".w...........w.",
    ".ww.........ww.",
    ".www..ooo..www.",
    "..wwoooooooww..",
    "yy.oyyyyyyyo.yy",
    ".oyyyyyyyyyyyo.",
    "...yxxoyoxxy...",
    "...oyyyyyyyo...",
    "....orrrrro....",
    "...orxrrrxro...",
    "....orrrrro....",
    ".....ooooo.....",
  ],
  "3dviz": [
    "......ww......",
    "....wwppww....",
    "..wwppppppww..",
    "wwppppppppppww",
    "wmwwppppppwwvw",
    "wmmmwwppwwvvvw",
    "wmmmmmwwvvvvvw",
    "wmmmmmwwvvvvvw",
    "wmmmmmwwvvvvvw",
    "wwmmmmwwvvvvww",
    "..wwmmwwvvww..",
    "....wwwwww....",
    "......ww......",
  ],
};

export function pixelPrint(name: string) {
  const rows: string[] = prints[name] ?? prints.pc;
  const canvas = document.createElement("canvas");
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const context = canvas.getContext("2d")!;
  rows.forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      if (pixel === ".") return;
      context.fillStyle = ink[pixel];
      context.fillRect(x, y, 1, 1);
    });
  });
  return canvas.toDataURL();
}

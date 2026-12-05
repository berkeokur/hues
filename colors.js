// Color math, naming and palette generation. No dependencies.
const Color = (() => {
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  function normHex(h) {
    h = String(h).trim().replace(/^#/, '').toLowerCase();
    if (/^[0-9a-f]{3}$/.test(h)) h = h.split('').map(c => c + c).join('');
    return /^[0-9a-f]{6}$/.test(h) ? h : null;
  }
  const hexToRgb = h => { h = normHex(h); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const rgbToHex = (r, g, b) => [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [h, s * 100, l * 100];
  }
  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360; s = clamp(s / 100); l = clamp(l / 100);
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0) * 255, f(8) * 255, f(4) * 255];
  }
  const hexToHsl = h => rgbToHsl(...hexToRgb(h));
  const hslToHex = (h, s, l) => rgbToHex(...hslToRgb(h, s, l));

  function rgbToHsb(r, g, b) {
    const [h] = rgbToHsl(r, g, b);
    const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255;
    return [h, max ? (max - min) / max * 100 : 0, max * 100];
  }
  function rgbToCmyk(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const k = 1 - Math.max(r, g, b);
    if (k === 1) return [0, 0, 0, 100];
    return [(1 - r - k) / (1 - k), (1 - g - k) / (1 - k), (1 - b - k) / (1 - k), k].map(v => v * 100);
  }
  function rgbToLab(r, g, b) {
    const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const [R, G, B] = [lin(r), lin(g), lin(b)];
    let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
    let y = (R * 0.2126 + G * 0.7152 + B * 0.0722);
    let z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    [x, y, z] = [f(x), f(y), f(z)];
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  function luminance(hex) {
    const [r, g, b] = hexToRgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(a, b) {
    const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  }
  const isLight = hex => luminance(hex) > 0.42;
  const textOn = hex => (isLight(hex) ? '000000' : 'ffffff');

  function mix(a, b, t = 0.5) {
    const A = hexToRgb(a), B = hexToRgb(b);
    return rgbToHex(...A.map((v, i) => v + (B[i] - v) * t));
  }
  // Tints → base → shades, light to dark.
  function shades(hex, steps = 21) {
    const out = [];
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      out.push(t < 0.5 ? mix('ffffff', hex, 0.06 + t * 2 * 0.94) : mix(hex, '000000', (t - 0.5) * 2 * 0.94));
    }
    out[Math.floor(steps / 2)] = normHex(hex);
    return out;
  }

  // ---- Naming: nearest named color in Lab space ----
  const NAMES = 'Black 000000|Night 0c090a|Charcoal 34282c|Gunmetal 2a3439|Onyx 353839|Jet 343434|Raisin Black 242124|Eerie Black 1b1b1b|Outer Space 414a4c|Davy\'s Gray 555555|Dim Gray 696969|Gray 808080|Taupe Gray 8b8589|Battleship Gray 848482|Silver c0c0c0|Light Gray d3d3d3|Gainsboro dcdcdc|Platinum e5e4e2|Anti-flash White f2f3f4|Snow fffafa|White ffffff|Ivory fffff0|Seashell fff5ee|Linen faf0e6|Cream fffdd0|Eggshell f0ead6|Alabaster edeae0|Bone e3dac9|Beige f5f5dc|Champagne f7e7ce|Wheat f5deb3|Khaki c3b091|Tan d2b48c|Ecru c2b280|Sand c2b280|Desert Sand edc9af|Buff f0dc82|Vanilla f3e5ab|Lemon Chiffon fffacd|Peach ffe5b4|Apricot fbceb1|Melon fdbcb4|Salmon fa8072|Light Coral f08080|Coral ff7f50|Tomato ff6347|Bittersweet fe6f5e|Vermilion e34234|Red ff0000|Imperial Red ed2939|Crimson dc143c|Cardinal c41e3a|Carmine 960018|Fire Brick b22222|Rufous a81c07|Burgundy 800020|Maroon 800000|Wine 722f37|Oxblood 4a0000|Chocolate Cosmos 58111a|Caput Mortuum 592720|Rust b7410e|Sienna 882d17|Burnt Sienna e97451|Terra Cotta e2725b|Copper b87333|Bronze cd7f32|Brown 964b00|Chocolate 7b3f00|Coffee 6f4e37|Umber 635147|Cafe Noir 4b3621|Seal Brown 59260b|Dark Brown 654321|Walnut 773f1a|Russet 80461b|Caramel af6f09|Ochre cc7722|Tawny cd5700|Pumpkin ff7518|Orange ffa500|Tangerine f28500|Carrot Orange ed9121|Princeton Orange f58025|Saffron f4c430|Marigold eaa221|Amber ffbf00|Sunglow ffcc33|Mustard ffdb58|Gold ffd700|Jonquil f4ca16|Yellow ffff00|Lemon fff700|Maize fbec5d|Naples Yellow fada5e|Flax eedc82|Citrine e4d00a|Old Gold cfb53b|Olive 808000|Olivine 9ab973|Moss Green 8a9a5b|Sage bcb88a|Celadon ace1af|Tea Green d0f0c0|Mint Cream f5fffa|Nyanza e9ffdb|Light Green 90ee90|Pistachio 93c572|Yellow Green 9acd32|Lime bfff00|Chartreuse 7fff00|Lawn Green 7cfc00|Green 00ff00|Kelly Green 4cbb17|Emerald 50c878|Jade 00a86b|Shamrock 009e60|Mint 3eb489|Sea Green 2e8b57|Forest Green 228b22|Office Green 008000|Hunter Green 355e3b|Dark Green 013220|Brunswick Green 1b4d3e|Castleton Green 00563f|Pine Green 01796f|Dartmouth Green 00703c|Fern Green 4f7942|Hooker\'s Green 49796b|Viridian 40826d|Persian Green 00a693|Jungle Green 29ab87|Mountain Meadow 30ba8f|Aquamarine 7fffd4|Turquoise 40e0d0|Tiffany Blue 0abab5|Light Sea Green 20b2aa|Teal 008080|Dark Slate Gray 2f4f4f|Midnight Green 004953|Caribbean Current 006d77|Dark Cyan 008b8b|Cyan 00ffff|Celeste b2ffff|Light Cyan e0ffff|Powder Blue b0e0e6|Non Photo Blue a4dded|Sky Blue 87ceeb|Light Blue add8e6|Baby Blue 89cff0|Columbia Blue c4d8e2|Uranian Blue afdbf5|Alice Blue f0f8ff|Ghost White f8f8ff|Lavender e6e6fa|Periwinkle ccccff|Vista Blue 7c9ed9|Cornflower Blue 6495ed|Carolina Blue 56a0d3|Picton Blue 45b1e8|Celestial Blue 4997d0|Steel Blue 4682b4|Air Force Blue 5d8aa8|Cerulean 007ba7|Blue Green 0d98ba|Pacific Blue 1ca9c9|Moonstone 3aa7b9|Dodger Blue 1e90ff|Azure 007fff|Bright Blue 0096ff|Blue 0000ff|Medium Blue 0000cd|Persian Blue 1c39bb|Cobalt 0047ab|Sapphire 0f52ba|True Blue 0073cf|Lapis Lazuli 26619c|Yale Blue 0f4d92|Indigo Dye 00416a|Prussian Blue 003153|Navy 000080|Oxford Blue 002147|Space Cadet 1d2951|Delft Blue 1f305e|Penn Blue 011f5b|Rich Black 010b13|Midnight Blue 191970|Dark Slate Blue 483d8b|Slate Blue 6a5acd|Slate Gray 708090|Cool Gray 8c92ac|Glaucous 6082b6|Ultramarine 3f00ff|Indigo 4b0082|Electric Indigo 6f00ff|Violet 8f00ff|Blue Violet 8a2be2|Grape 6f2da8|Rebecca Purple 663399|Purple 800080|Tyrian Purple 66023c|Byzantium 702963|Eggplant 614051|Plum dda0dd|Orchid da70d6|Mauve e0b0ff|Lilac c8a2c8|Wisteria c9a0dc|Thistle d8bfd8|Amethyst 9966cc|Lavender Gray c4c3d0|Heliotrope df73ff|Magenta ff00ff|Fuchsia c154c1|Steel Pink cc33cc|Purpureus 9a4eae|Raspberry e30b5c|Cerise de3163|Amaranth e52b50|Ruby e0115f|Rose ff007f|Hot Pink ff69b4|Deep Pink ff1493|Rose Pink ff66cc|Cherry Blossom Pink ffb7c5|Pink ffc0cb|Light Pink ffb6c1|Lavender Blush fff0f5|Misty Rose ffe4e1|Pale Dogwood edcdc2|Rose Quartz aa98a9|Puce cc8899|Old Rose c08081|Rosy Brown bc8f8f|Cinereous 98817b|Taupe 483c32|Dun c2b280|Coyote 81613c|Field Drab 6c541e|Liver 674c47|Van Dyke 664228|Bistre 3d2b1f|Licorice 1a1110|Jet Black 0e0e10'
    .split('|').map(s => { const i = s.lastIndexOf(' '); const hex = s.slice(i + 1); return { name: s.slice(0, i), lab: rgbToLab(...hexToRgb(hex)) }; });
  function name(hex) {
    const lab = rgbToLab(...hexToRgb(hex));
    let best = NAMES[0], bd = Infinity;
    for (const n of NAMES) {
      const d = (n.lab[0] - lab[0]) ** 2 + (n.lab[1] - lab[1]) ** 2 + (n.lab[2] - lab[2]) ** 2;
      if (d < bd) { bd = d; best = n; }
    }
    return best.name;
  }

  // ---- Palette generation ----
  // Harmonious palettes: pick a scheme of hue offsets around a base hue,
  // then spread lightness so the palette mixes darks, mids and lights.
  const SCHEMES = {
    analogous: [0, 25, -25, 50, -50],
    monochromatic: [0, 0, 0, 0, 0],
    complementary: [0, 180, 15, 195, -15],
    splitComplementary: [0, 150, 210, 20, 170],
    triadic: [0, 120, 240, 15, 135],
    tetradic: [0, 90, 180, 270, 30],
    shades: [0, 0, 5, -5, 0],
  };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function generate(current, locked, scheme = 'auto') {
    const n = current.length;
    const lockedHex = current.filter((_, i) => locked[i]);
    const names = Object.keys(SCHEMES);
    if (scheme === 'random') return current.map((hex, i) => locked[i] ? hex : hslToHex(rand(0, 360), rand(10, 100), rand(8, 94)));
    const pick = scheme === 'auto' || !SCHEMES[scheme] ? names[(Math.random() * names.length) | 0] : scheme;
    const offsets = SCHEMES[pick];
    const baseHue = lockedHex.length ? hexToHsl(lockedHex[(Math.random() * lockedHex.length) | 0])[0] : rand(0, 360);
    const baseSat = lockedHex.length ? hexToHsl(lockedHex[0])[1] : rand(30, 85);

    const lightLevels = shuffle(Array.from({ length: n }, (_, i) => 10 + (i + rand(0.1, 0.9)) * (82 / n)));
    const hueOrder = shuffle(Array.from({ length: n }, (_, i) => offsets[i % offsets.length]));

    return current.map((hex, i) => {
      if (locked[i]) return hex;
      const h = baseHue + hueOrder[i] + rand(-10, 10);
      const l = lightLevels[i];
      // Very light / very dark colors look best less saturated.
      const edge = Math.abs(l - 50) / 50;
      const s = clamp(baseSat + rand(-30, 25) - edge * 25, 4, 100) ;
      return hslToHex(h, s * (pick === 'shades' ? 0.9 : 1), l);
    });
  }

  return { normHex, hexToRgb, rgbToHex, rgbToHsl, hslToRgb, hexToHsl, hslToHex, rgbToHsb, rgbToCmyk, rgbToLab,
    luminance, contrast, isLight, textOn, mix, shades, name, generate, SCHEMES, clamp };
})();

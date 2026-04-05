const ones = [
  "",
  "một",
  "hai",
  "ba",
  "bốn",
  "năm",
  "sáu",
  "bảy",
  "tám",
  "chín",
];

const positions = ["", "nghìn", "triệu", "tỷ"];

function readGroup(hundreds: number, tens: number, units: number, showZeroHundreds: boolean): string {
  const parts: string[] = [];

  if (hundreds > 0) {
    parts.push(ones[hundreds] + " trăm");
  } else if (showZeroHundreds) {
    parts.push("không trăm");
  }

  if (tens > 1) {
    parts.push(ones[tens] + " mươi");
    if (units === 1) {
      parts.push("mốt");
    } else if (units === 5) {
      parts.push("lăm");
    } else if (units > 0) {
      parts.push(ones[units]);
    }
  } else if (tens === 1) {
    parts.push("mười");
    if (units === 5) {
      parts.push("lăm");
    } else if (units > 0) {
      parts.push(ones[units]);
    }
  } else if (units > 0) {
    if (hundreds > 0 || showZeroHundreds) {
      parts.push("lẻ");
    }
    parts.push(ones[units]);
  }

  return parts.join(" ");
}

export function numberToWordsVN(n: number): string {
  if (n === 0) return "không đồng";
  if (n < 0) return "âm " + numberToWordsVN(-n);

  n = Math.round(n);

  const groups: number[] = [];
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }

  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;

    const hundreds = Math.floor(g / 100);
    const tens = Math.floor((g % 100) / 10);
    const units = g % 10;

    const showZero = i < groups.length - 1;
    const text = readGroup(hundreds, tens, units, showZero);
    if (text) {
      parts.push(text + (positions[i] ? " " + positions[i] : ""));
    }
  }

  return parts.join(" ") + " đồng";
}

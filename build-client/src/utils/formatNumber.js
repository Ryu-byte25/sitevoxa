export function formatCurrency(value) {
  if (value === null || value === undefined) return "";

  const stringValue = String(value).trim();

  // Extract any leading currency symbol(s)
  const currency =
    stringValue.match(/^[^\d-]+/)?.[0] || "";

  // Remove everything except digits, decimal point and minus sign
  const number = Number(
    stringValue.replace(/[^\d.-]/g, "")
  );

  if (isNaN(number)) return stringValue;

  let formatted;

  if (number >= 1_000_000_000) {
    formatted = `${(number / 1_000_000_000).toFixed(1)}B`;
  } else if (number >= 1_000_000) {
    formatted = `${(number / 1_000_000).toFixed(1)}M`;
  } else if (number >= 1_000) {
    formatted = `${(number / 1_000).toFixed(1)}K`;
  } else {
    formatted = number.toLocaleString();
  }

  return `${currency}${formatted}`;
}

export function formatNumber(value) {
  const number = Number(value);

  if (isNaN(number)) return value;

  if (number >= 1_000_000_000) {
    return `${(number / 1_000_000_000).toFixed(1)}B`;
  }

  if (number >= 1_000_000) {
    return `${(number / 1_000_000).toFixed(1)}M`;
  }

  if (number >= 1_000) {
    return `${(number / 1_000).toFixed(1)}K`;
  }

  return number.toLocaleString();
}
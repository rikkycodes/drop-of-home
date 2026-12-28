export const groups = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
export const places = [
  ["Salt Lake", 22.5867, 88.417],
  ["New Town", 22.578, 88.469],
  ["Ballygunge", 22.526, 88.365],
  ["Park Street", 22.554, 88.352],
  ["Howrah", 22.59, 88.313],
  ["Dum Dum", 22.642, 88.43],
];
export const banks = [
  "Lakeview Blood Centre",
  "Eastside Blood Bank",
  "Lotus Community Centre",
  "Central Blood Bank",
  "Riverfront Blood Centre",
  "North Star Blood Bank",
];
export function distance(a, b) {
  const r = Math.PI / 180;
  return (
    12742 *
    Math.asin(
      Math.sqrt(
        Math.sin(((b[1] - a[1]) * r) / 2) ** 2 +
          Math.cos(a[1] * r) *
            Math.cos(b[1] * r) *
            Math.sin(((b[2] - a[2]) * r) / 2) ** 2,
      ),
    )
  );
}

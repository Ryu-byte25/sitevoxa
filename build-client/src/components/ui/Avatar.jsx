export default function Avatar({
  name = "User",
  size = "md",
}) {
  const initials = name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-12 w-12 text-base",
  };

  return (
    <div
      className={`flex items-center justify-center rounded-full bg-green-600 text-white font-semibold ${sizes[size]}`}
    >
      {initials}
    </div>
  );
}
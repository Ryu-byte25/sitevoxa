export default function PageContainer({
  children,
}) {
  return (
    <main
      className="
        mx-auto
        w-full
        max-w-[1700px]
        px-6
        py-8
        sm:px-8
        lg:px-10
        xl:px-12
        2xl:px-14
      "
    >
      <div className="space-y-10">
        {children}
      </div>
    </main>
  );
}
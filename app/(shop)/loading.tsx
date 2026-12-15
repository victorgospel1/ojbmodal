export default function Loading() {
  return (
    <div className="container-x py-8" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-[300px] w-full" />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i}>
            <div className="skeleton aspect-square" />
            <div className="skeleton mt-3 h-4 w-4/5" />
            <div className="skeleton mt-2 h-4 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

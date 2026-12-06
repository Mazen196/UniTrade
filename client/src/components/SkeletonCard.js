export default function SkeletonGrid({ count = 8 }) {
  return (
    <div className="items-grid" aria-busy="true" aria-label="Loading items">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-card">
          <div className="skeleton-box skeleton-img" />
          <div className="skeleton-body">
            <div className="skeleton-box skeleton-line-sm" />
            <div className="skeleton-box skeleton-line-lg" />
            <div className="skeleton-box skeleton-line-md" />
            <div className="skeleton-box skeleton-line-sm" />
            <div className="skeleton-box skeleton-btn" />
          </div>
        </div>
      ))}
    </div>
  );
}
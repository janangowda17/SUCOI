import React from "react";

interface GrowingTreeProps {
  completedCount: number;
  totalCount: number;
}

export const GrowingTree: React.FC<GrowingTreeProps> = ({ completedCount, totalCount }) => {
  const percentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  let filter = "grayscale(0.7) brightness(0.7)";
  let transform = "scale(1)";
  let isThriving = false;
  let message =
    totalCount === 0
      ? "Start adding tasks!"
      : "Add tasks to start growing your tree! 🌱";

  if (percentage === 0) {
    filter = "grayscale(0.7) brightness(0.7)";
    transform = "scale(1)";
    message =
      totalCount === 0
        ? "Start adding tasks!"
        : "Add tasks to start growing your tree! 🌱";
  } else if (percentage < 40) {
    filter = "grayscale(0.5) brightness(0.85)";
    transform = "scale(1.05)";
    message = "Keep growing! Your tree is starting to flourish! 🌿";
  } else if (percentage < 75) {
    filter = "grayscale(0.3) brightness(1)";
    transform = "scale(1.1)";
    message = "Almost there! Your tree is getting stronger! 🌲";
  } else {
    filter = "grayscale(0) brightness(1.4) drop-shadow(0 0 40px rgba(86, 171, 47, 0.8))";
    transform = "scale(1.15)";
    isThriving = true;
    message = "Incredible! Your tree is thriving with positive energy! ✨🌳";
  }

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-stone-200/90 bg-white p-8 text-center">
      {/* Progress Bar */}
      <div className="rounded-xl bg-[#f8f9fa] p-4 text-left">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-stone-600">Progress</span>
          <span className="font-mono font-semibold tabular-nums text-[#2D5A43]">{percentage}%</span>
        </div>
        <div className="h-5 overflow-hidden rounded-full bg-[#e0e0e0]">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${percentage}%`,
              background: "linear-gradient(90deg, #56ab2f, #a8e063)",
            }}
          />
        </div>
      </div>

      {/* Exact Original Tree Display from dashboard.html */}
      <div className="my-8 flex flex-col items-center justify-center py-4">
        <div
          id="treeDisplay"
          role="img"
          aria-label={`Weekly goals tree at ${percentage}% completion`}
          className={`select-none leading-none transition-all duration-700 ${
            isThriving ? "animate-tree-pulse" : ""
          }`}
          style={{
            fontSize: "150px",
            filter,
            transform: isThriving ? undefined : transform,
          }}
        >
          🌳
        </div>

        <h3 className="mt-6 text-lg font-semibold text-[#2D5A43]">{message}</h3>
      </div>

      {/* Exact Completed & Total Tasks Counters */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl bg-[#f8f9fa] p-5">
          <div className="font-mono text-3xl font-bold tabular-nums text-[#2D5A43]">
            {completedCount}
          </div>
          <div className="mt-1 text-sm text-stone-600">Completed</div>
        </div>
        <div className="rounded-xl bg-[#f8f9fa] p-5">
          <div className="font-mono text-3xl font-bold tabular-nums text-[#2D5A43]">
            {totalCount}
          </div>
          <div className="mt-1 text-sm text-stone-600">Total Tasks</div>
        </div>
      </div>
    </div>
  );
};

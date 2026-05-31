import { createSignal, splitProps } from "solid-js";

export function Checkbox(props: {
  class?: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
}) {
  const [local, others] = splitProps(props, ["class", "checked", "onChange", "label"]);
  const [internalChecked, setInternalChecked] = createSignal(false);

  const isChecked = () =>
    local.checked !== undefined ? local.checked : internalChecked();

  const handleChange = (e: Event) => {
    const target = e.target as HTMLInputElement;
    if (local.onChange) {
      local.onChange(target.checked);
    } else {
      setInternalChecked(target.checked);
    }
  };

  return (
    <label
      class={`inline-flex items-center gap-2 cursor-pointer font-mono text-sm ${
        local.class || ""
      }`}
    >
      <input
        type="checkbox"
        checked={isChecked()}
        onChange={handleChange}
        class="sr-only"
        {...others}
      />
      <div
        class={`w-4 h-4 border flex items-center justify-center ${
          isChecked()
            ? "bg-blue-500/80 border-blue-500/70"
            : "bg-gray-900 border-border hover:border-blue-400"
        }`}
      >
        <svg
          class={`w-3 h-3 text-white ${isChecked() ? "" : "invisible"}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="3"
            d="M5 13l4 4L19 7"
          />
        </svg>
      </div>
      {local.label && (
        <span class="text-gray-400 select-none">{local.label}</span>
      )}
    </label>
  );
}
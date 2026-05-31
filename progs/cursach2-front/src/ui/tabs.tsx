import { createSignal, createContext, useContext, Show } from "solid-js";

interface TabsContextValue {
  activeValue: () => string;
  setActiveValue: (v: string) => void;
}

const TabsContext = createContext<TabsContextValue>();

function useTabs() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("Tab components must be used within <Tabs>");
  return ctx;
}

export const Tabs = (props: {
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  class?: string;
  children?: any;
}) => {
  const [internalValue, setInternalValue] = createSignal(
    props.defaultValue || "",
  );

  const activeValue = () => props.value ?? internalValue();
  const setActiveValue = (v: string) => {
    props.onValueChange?.(v);
    setInternalValue(v);
  };

  return (
    <TabsContext.Provider value={{ activeValue, setActiveValue }}>
      {props.children}
    </TabsContext.Provider>
  );
};

export const TabList = (props: { class?: string; children?: any }) => {
  return (
    <div class={`flex bg-gray-700 p-1 ${props.class || ""}`}>
      {props.children}
    </div>
  );
};

export const TabTrigger = (props: {
  value: string;
  class?: string;
  children?: any;
}) => {
  const { activeValue, setActiveValue } = useTabs();
  const isActive = () => activeValue() === props.value;

  return (
    <button
      onClick={() => setActiveValue(props.value)}
      class={`px-2 py-1 text-sm font-mono cursor-pointer ${
        isActive()
          ? "text-blue-600 dark:text-blue-400 dark:border-blue-400 bg-gray-900"
          : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
      } ${props.class || ""}`}
      role="tab"
      aria-selected={isActive()}
      aria-controls={`tab-panel-${props.value}`}
      id={`tab-${props.value}`}
    >
      {props.children}
    </button>
  );
};

export const TabContent = (props: {
  value: string;
  class?: string;
  children?: any;
}) => {
  const { activeValue } = useTabs();
  const isActive = () => activeValue() === props.value;

  return (
    <Show when={isActive()}>
      <div
        class={props.class || ""}
        role="tabpanel"
        id={`tab-panel-${props.value}`}
        aria-labelledby={`tab-${props.value}`}
      >
        {props.children}
      </div>
    </Show>
  );
};

export const Tab = (props: any) => props;

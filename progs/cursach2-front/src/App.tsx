import "./App.css";
import { createSignal, For, onMount, Show } from "solid-js";
import { Checkbox } from "./ui/checkbox";
import { TabContent, TabList, TabTrigger, Tabs } from "./ui/tabs";

interface EncodingStats {
  entropy: number;
  maxEntropy: number;
  avgCodeLength: number;
  alphabetRedundancy: number;
  codeRedundancy: number;
  efficiency: number;
  compressionRatio: number;
  kraftInequality: number;
  isPrefixCode: boolean;
}

interface EncodeResponse {
  encodedText: string;
  prefixCodes: Record<string, string>;
  hammingPad: number;
  stats: EncodingStats;
}

interface DecodeResponse {
  decodedText: string;
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = createSignal(false);
  const [username, setUsername] = createSignal("");

  const [showAuthModal, setShowAuthModal] = createSignal(false);
  const [authMode, setAuthMode] = createSignal<"login" | "signup">("login");
  const [authLogin, setAuthLogin] = createSignal("");
  const [authPassword, setAuthPassword] = createSignal("");
  const [authError, setAuthError] = createSignal("");
  const [authLoading, setAuthLoading] = createSignal(false);

  const [mainText, setMainText] = createSignal("");
  const [prefixCodesText, setPrefixCodesText] = createSignal("");
  const [method, setMethod] = createSignal("shannon");
  const [useHamming, setUseHamming] = createSignal(false);
  const [outerTab, setOuterTab] = createSignal("encode");

  const [showModal, setShowModal] = createSignal(false);
  const [modalMode, setModalMode] = createSignal<"encode" | "decode">("encode");
  const [encodeResult, setEncodeResult] = createSignal<EncodeResponse | null>(
    null,
  );
  const [decodedText, setDecodedText] = createSignal("");
  const [isLoading, setIsLoading] = createSignal(false);
  const [error, setError] = createSignal("");

  const [hammingWasApplied, setHammingWasApplied] = createSignal(false);
  const [decodeUseHamming, setDecodeUseHamming] = createSignal(false);
  const [decodeHammingPad, setDecodeHammingPad] = createSignal(0);

  onMount(async () => {
    try {
      const res = await fetch("/current_user");
      if (res.ok) {
        const name = await res.text();
        setIsLoggedIn(true);
        setUsername(name);
      }
    } catch {
      // backend not available, ignore
    }
  });

  const handleAuthSubmit = async () => {
    if (!authLogin().trim() || !authPassword().trim()) {
      setAuthError("Заполните все поля");
      return;
    }
    setAuthLoading(true);
    setAuthError("");

    try {
      const url = authMode() === "login" ? "/login" : "/signup";
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          login: authLogin().trim(),
          password: authPassword(),
        }),
      });

      if (!res.ok) {
        if (authMode() === "signup") {
          try {
            const err = await res.json();
            setAuthError(err.error || "Ошибка регистрации");
          } catch {
            setAuthError("Ошибка регистрации");
          }
          return;
        }
        setAuthError("Неверный логин или пароль");
        return;
      }

      setIsLoggedIn(true);
      setUsername(authLogin().trim());
      setShowAuthModal(false);
      setAuthLogin("");
      setAuthPassword("");
      setError("");
    } catch {
      setAuthError("Ошибка соединения с сервером");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setIsLoggedIn(false);
    setUsername("");
  };

  const requireAuth = (): boolean => {
    if (!isLoggedIn()) {
      setError("Необходимо авторизоваться");
      setAuthMode("login");
      setShowAuthModal(true);
      return false;
    }
    return true;
  };

  const handleAuthError = (res: Response): boolean => {
    if (res.status === 401) {
      setIsLoggedIn(false);
      setUsername("");
      setError("Сессия истекла. Авторизуйтесь заново.");
      openAuth("login");
      return true;
    }
    return false;
  };

  const handleEncode = async () => {
    if (!requireAuth()) return;

    const text = mainText().trim();
    if (!text) {
      setError("Введите текст для кодирования");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/encode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          method: method(),
          hamming: useHamming(),
        }),
      });

      if (handleAuthError(res)) return;

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка кодирования");
      }

      const data: EncodeResponse = await res.json();
      setEncodeResult(data);
      setHammingWasApplied(useHamming());
      setModalMode("encode");
      setShowModal(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Неизвестная ошибка");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDecode = async () => {
    if (!requireAuth()) return;

    const text = mainText().trim();
    if (!text) {
      setError("Введите закодированный текст");
      return;
    }
    if (!prefixCodesText().trim()) {
      setError("Введите префиксные коды");
      return;
    }

    let codes: Record<string, string>;
    try {
      codes = JSON.parse(prefixCodesText());
    } catch {
      setError("Неверный формат префиксных кодов (ожидается JSON)");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          encodedText: text,
          prefixCodes: codes,
          hammingApplied: decodeUseHamming(),
          hammingPad: decodeHammingPad(),
        }),
      });

      if (handleAuthError(res)) return;

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка декодирования");
      }

      const data: DecodeResponse = await res.json();
      setDecodedText(data.decodedText);
      setModalMode("decode");
      setShowModal(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Неизвестная ошибка");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUseForDecode = () => {
    const er = encodeResult();
    if (!er) return;
    setOuterTab("decode");
    setMainText(er.encodedText);
    setPrefixCodesText(JSON.stringify(er.prefixCodes, null, 2));
    setDecodeUseHamming(hammingWasApplied());
    setDecodeHammingPad(er.hammingPad);
    setShowModal(false);
  };

  const handleFileOpen = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setMainText(reader.result as string);
    };
    reader.readAsText(file);
    input.value = "";
  };

  const closeModal = () => {
    setShowModal(false);
    setEncodeResult(null);
    setDecodedText("");
  };

  const openAuth = (mode: "login" | "signup") => {
    setAuthError("");
    setAuthLogin("");
    setAuthPassword("");
    setAuthMode(mode);
    setShowAuthModal(true);
  };

  const methodTabs = (
    <Tabs value={method()} onValueChange={setMethod}>
      <div class="flex flex-row gap-2 justify-center items-center">
        <p>Методом</p>
        <TabList>
          <TabTrigger value="shannon">Шеннона-Фано</TabTrigger>
          <TabTrigger value="huffman">Хаффмана</TabTrigger>
        </TabList>
      </div>
    </Tabs>
  );

  return (
    <>
      <section>
        <div class="flex flex-col items-center gap-4">
          <div class="flex flex-row gap-3 justify-center items-center mt-4 -mb-2">
            <Show
              when={!isLoggedIn()}
              fallback={
                <>
                  <span class="font-mono text-sm text-blue-400">
                    {username()}
                  </span>
                  <button
                    onClick={handleLogout}
                    class="border border-[var(--border)] font-mono text-xs px-3 py-1 bg-gray-800 hover:text-white active:bg-gray-900 cursor-pointer"
                  >
                    Выйти
                  </button>
                </>
              }
            >
              <button
                onClick={() => openAuth("login")}
                class="border border-[var(--border)] font-mono text-xs px-3 py-1 bg-gray-800 hover:text-white active:bg-gray-900 cursor-pointer"
              >
                Войти
              </button>
              <button
                onClick={() => openAuth("signup")}
                class="border border-[var(--border)] font-mono text-xs px-3 py-1 bg-gray-800 hover:text-white active:bg-gray-900 cursor-pointer"
              >
                Регистрация
              </button>
            </Show>
          </div>

          <img
            src="src/assets/logo.gif"
            alt="logo"
            draggable="false"
            class="select-none"
          />
          <Tabs value={outerTab()} onValueChange={setOuterTab}>
            <div class="flex flex-row gap-2 justify-center items-center">
              <p>Текст для</p>
              <TabList>
                <TabTrigger value="encode">Кодирования</TabTrigger>
                <TabTrigger value="decode">Декодирования</TabTrigger>
              </TabList>
            </div>
            <textarea
              value={mainText()}
              onInput={(e) => setMainText(e.currentTarget.value)}
              class="h-40 w-full border bg-gray-800 p-2 focus:ring-2 focus:ring-blue-500/50 outline-none font-mono text-sm resize-y"
              placeholder={
                outerTab() === "encode"
                  ? "Введите текст (до 20000 символов)..."
                  : "Вставьте закодированный текст (бинарная строка)..."
              }
            />
            <div class="flex flex-row justify-end">
              <button
                onClick={() => document.getElementById("file-input")?.click()}
                class="font-mono text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                Загрузить из файла
              </button>
              <input
                id="file-input"
                type="file"
                accept=".txt"
                class="hidden"
                onChange={handleFileOpen}
              />
            </div>
            {methodTabs}
            <Show when={outerTab() === "encode"}>
              <Checkbox
                label="Код Хэмминга"
                checked={useHamming()}
                onChange={setUseHamming}
              />
            </Show>
            <Show when={outerTab() === "decode"}>
              <div class="flex flex-row gap-3 items-center">
                <Checkbox
                  label="Код Хэмминга"
                  checked={decodeUseHamming()}
                  onChange={setDecodeUseHamming}
                />
                <div class="h-6 flex flex-row gap-1 items-center">
                  <Show when={decodeUseHamming()}>
                    <span class="font-mono text-xs text-[var(--text)]">
                      доп. биты
                    </span>
                    <input
                      type="number"
                      value={decodeHammingPad()}
                      onInput={(e) =>
                        setDecodeHammingPad(
                          Number.parseInt(e.currentTarget.value) || 0,
                        )
                      }
                      class="w-12 border bg-gray-800 p-1 font-mono text-xs outline-none text-center text-[var(--text-h)]"
                      min="0"
                      max="3"
                    />
                  </Show>
                </div>
              </div>
            </Show>
            <TabContent value="encode">
              <button
                type="submit"
                onClick={handleEncode}
                disabled={isLoading()}
                class="border border-[var(--border)] font-mono text-sm px-4 py-1.5 bg-gray-700 hover:text-white active:bg-gray-900 active:text-blue-400 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading() ? "Кодирую..." : "Кодировать"}
              </button>
            </TabContent>
            <TabContent value="decode" class="w-full">
              <div class="flex flex-col gap-2">
                <p>Префиксные коды</p>
                <textarea
                  value={prefixCodesText()}
                  onInput={(e) => setPrefixCodesText(e.currentTarget.value)}
                  class="h-20 w-full border bg-gray-800 p-2 focus:ring-2 focus:ring-blue-500/50 outline-none font-mono text-sm resize-y"
                  placeholder='{"символ":"код", ...}'
                />
                <button
                  type="submit"
                  onClick={handleDecode}
                  disabled={isLoading()}
                  class="mt-2 w-min self-center border border-[var(--border)] font-mono text-sm px-4 py-1.5 bg-gray-700 hover:text-white active:bg-gray-900 active:text-blue-400 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isLoading() ? "Декодирую..." : "Декодировать"}
                </button>
              </div>
            </TabContent>
          </Tabs>

          <Show when={error()}>
            <div class="w-full border border-red-500/50 bg-red-900/20 text-red-400 font-mono text-sm p-3">
              {error()}
            </div>
          </Show>
        </div>
      </section>

      <Show when={showModal()}>
        <div
          class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div
            class="bg-[var(--bg)] border border-[var(--border)] shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between p-4 border-b border-[var(--border)]">
              <Show when={modalMode() === "encode"}>
                <img
                  src="src/assets/encode.gif"
                  alt="Результат кодирования"
                  class="h-8 select-none"
                />
              </Show>
              <Show when={modalMode() === "decode"}>
                <img
                  src="src/assets/decode.gif"
                  alt="Результат декодирования"
                  class="h-8 select-none"
                />
              </Show>
              <button
                onClick={closeModal}
                class="text-gray-400 hover:text-white text-xl leading-none cursor-pointer select-none"
              >
                &times;
              </button>
            </div>

            <div class="p-4 overflow-y-auto flex flex-col gap-4">
              <Show when={modalMode() === "encode" && encodeResult()}>
                {(er) => (
                  <>
                    <div>
                      <p class="font-mono text-sm text-[var(--text)] mb-1 select-none">
                        Закодированный текст:
                      </p>
                      <div class="border border-[var(--border)] bg-gray-900 p-3 font-mono text-xs break-all max-h-32 overflow-y-auto text-[var(--text-h)]">
                        {er().encodedText}
                      </div>
                    </div>

                    <div>
                      <p class="font-mono text-sm text-[var(--text)] mb-1 select-none">
                        Префиксные коды:
                      </p>
                      <div class="border border-[var(--border)] bg-gray-900 p-3 font-mono text-xs grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 max-h-40 overflow-y-auto">
                        <For each={Object.entries(er().prefixCodes)}>
                          {([char, code]) => (
                            <div class="text-[var(--text-h)]">
                              <span class="text-blue-400">
                                {char === " "
                                  ? "␣"
                                  : char === "\n"
                                    ? "\\n"
                                    : char === "\t"
                                      ? "\\t"
                                      : char}
                              </span>
                              <span class="text-[var(--text)] mx-1">→</span>
                              <span>{code}</span>
                            </div>
                          )}
                        </For>
                      </div>
                    </div>

                    <div>
                      <p class="font-mono text-sm text-[var(--text)] mb-1 select-none">
                        Количественные характеристики:
                      </p>
                      <div class="border border-[var(--border)] bg-gray-900 p-3 font-mono text-xs flex flex-col gap-1">
                        <StatRow label="Энтропия H" value={er().stats.entropy} />
                        <StatRow
                          label="Макс. энтропия Hmax"
                          value={er().stats.maxEntropy}
                        />
                        <StatRow
                          label="Средняя длина кода L"
                          value={er().stats.avgCodeLength}
                        />
                        <StatRow
                          label="Избыточность алфавита"
                          value={`${er().stats.alphabetRedundancy}%`}
                        />
                        <StatRow
                          label="Избыточность кода"
                          value={er().stats.codeRedundancy}
                        />
                        <StatRow
                          label="Эффективность"
                          value={`${er().stats.efficiency}%`}
                        />
                        <StatRow
                          label="Коэффициент сжатия"
                          value={er().stats.compressionRatio}
                        />
                        <StatRow
                          label="Неравенство Крафта"
                          value={er().stats.kraftInequality}
                        />
                        <div class="flex gap-2 text-[var(--text)] mt-1">
                          <span class="text-[var(--text)]">Префиксность:</span>
                          <span
                            class={
                              er().stats.isPrefixCode
                                ? "text-green-400"
                                : "text-red-400"
                            }
                          >
                            {er().stats.isPrefixCode ? "Да" : "Нет"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </Show>

              <Show when={modalMode() === "decode" && decodedText()}>
                {(dt) => (
                  <div>
                    <p class="font-mono text-sm text-[var(--text)] mb-1 select-none">
                      Декодированный текст:
                    </p>
                    <div class="border border-[var(--border)] bg-gray-900 p-3 font-mono text-sm break-all max-h-60 overflow-y-auto text-[var(--text-h)] whitespace-pre-wrap">
                      {dt()}
                    </div>
                  </div>
                )}
              </Show>
            </div>

            <div class="flex justify-between p-4 border-t border-[var(--border)]">
              <Show when={modalMode() === "encode"}>
                <button
                  onClick={handleUseForDecode}
                  class="border border-blue-500/50 font-mono text-sm px-3 py-1.5 bg-blue-900/30 text-blue-400 hover:bg-blue-900/50 active:bg-blue-800/50 cursor-pointer"
                >
                  Использовать для декодирования
                </button>
                <div />
              </Show>
              <button
                onClick={closeModal}
                class="border border-[var(--border)] font-mono text-sm px-4 py-1.5 bg-gray-700 hover:text-white active:bg-gray-900 cursor-pointer"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      </Show>

      <Show when={showAuthModal()}>
        <div
          class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => setShowAuthModal(false)}
        >
          <div
            class="bg-[var(--bg)] border border-[var(--border)] shadow-2xl max-w-sm w-full flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between p-4 border-b border-[var(--border)]">
              <p class="text-md font-mono text-[var(--text-h)] select-none">
                {authMode() === "login" ? "Вход" : "Регистрация"}
              </p>
              <button
                onClick={() => setShowAuthModal(false)}
                class="text-gray-400 hover:text-white text-xl leading-none cursor-pointer select-none"
              >
                &times;
              </button>
            </div>
            <div class="p-4 flex flex-col gap-3">
              <input
                value={authLogin()}
                onInput={(e) => setAuthLogin(e.currentTarget.value)}
                placeholder="Логин"
                class="border bg-gray-800 p-2 font-mono text-sm outline-none focus:ring-2 focus:ring-blue-500/50 text-[var(--text-h)]"
              />
              <input
                type="password"
                value={authPassword()}
                onInput={(e) => setAuthPassword(e.currentTarget.value)}
                placeholder="Пароль"
                class="border bg-gray-800 p-2 font-mono text-sm outline-none focus:ring-2 focus:ring-blue-500/50 text-[var(--text-h)]"
              />
              <Show when={authError()}>
                <div class="text-red-400 font-mono text-xs">{authError()}</div>
              </Show>
              <button
                onClick={handleAuthSubmit}
                disabled={authLoading()}
                class="border border-[var(--border)] font-mono text-sm px-4 py-1.5 bg-gray-700 hover:text-white active:bg-gray-900 disabled:opacity-50 cursor-pointer"
              >
                {authLoading()
                  ? "..."
                  : authMode() === "login"
                    ? "Войти"
                    : "Зарегистрироваться"}
              </button>
              <button
                onClick={() => {
                  setAuthError("");
                  setAuthMode(
                    authMode() === "login" ? "signup" : "login",
                  );
                }}
                class="font-mono text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                {authMode() === "login"
                  ? "Нет аккаунта? Зарегистрироваться"
                  : "Уже есть аккаунт? Войти"}
              </button>
            </div>
          </div>
        </div>
      </Show>
    </>
  );
}

function StatRow(props: { label: string; value: string | number }) {
  return (
    <div class="flex gap-2 text-[var(--text)]">
      <span class="w-48 shrink-0 text-[var(--text)]">{props.label}:</span>
      <span class="text-[var(--text-h)]">{props.value}</span>
    </div>
  );
}

export default App;

import React from "react";
import { createRoot } from "react-dom/client";
import { PRESENTER_CH, type PresenterMsg } from "./utils/presenterBus";

type State = {
  text: string;
  ref: string;
  version: string;
  dark: boolean;
  px: number;
  padded: boolean;
  showRef: boolean;
  blackout: boolean;
};

function PresenterApp() {
  const [state, setState] = React.useState<State>({
    text: "",
    ref: "",
    version: "KJV",
    dark: true,
    px: 64,
    padded: true,
    showRef: true,
    blackout: false,
  });

  React.useEffect(() => {
    const ch = new BroadcastChannel(PRESENTER_CH);

    const onMsg = (e: MessageEvent<PresenterMsg>) => {
      const m = e.data;
      if (!m || !m.type) return;

      setState((s) => {
        switch (m.type) {
          case "SET_PROGRAM":
            return { ...s, text: m.payload.text, ref: m.payload.verseRef, version: m.payload.version };
          case "BLACKOUT":
            return { ...s, blackout: m.payload.on };
          case "THEME":
            return { ...s, dark: m.payload.dark };
          case "FONT":
            return { ...s, px: m.payload.px };
          case "PADDING":
            return { ...s, padded: m.payload.padded };
          case "SHOW_REF":
            return { ...s, showRef: m.payload.show };
          default:
            return s;
        }
      });
    };

    ch.addEventListener("message", onMsg);

    // Handshake so controller knows we’re ready
    ch.postMessage({ type: "INIT", payload: { ready: true } });

    return () => {
      ch.removeEventListener("message", onMsg);
      ch.close();
    };
  }, []);

  if (state.blackout) {
    return <div style={{ width: "100vw", height: "100vh", background: "#000" }} />;
  }

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: state.dark ? "#0a0a0a" : "#ffffff",
        color: state.dark ? "#fafafa" : "#111111",
      }}
    >
      <div
        style={{
          maxWidth: 1100,
          textAlign: "center",
          lineHeight: 1.15,
          padding: state.padded ? "6rem" : "1.5rem",
          fontSize: state.px,
          fontWeight: 600,
          wordWrap: "break-word",
          overflowWrap: "anywhere",
        }}
      >
        <div>{state.text || " "}</div>
        {state.showRef && (
          <div style={{ marginTop: "1rem", opacity: 0.7, fontSize: 16 }}>
            {state.ref} · {state.version}
          </div>
        )}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<PresenterApp />);

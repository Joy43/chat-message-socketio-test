"use client";

import { useState } from "react";

const fakeData = {
  title: "Welcome to our platform",
  description: "We provide the best digital solutions for your business.",
  button: "Get Started",
};

export default function TranslateDemo() {
  const [lang, setLang] = useState("es");
  const [translated, setTranslated] = useState<any>({});
  const [loading, setLoading] = useState(false);

  const translateAll = async () => {
    setLoading(true);

    const texts = Object.values(fakeData);

    const res = await fetch(
      `https://translation.googleapis.com/language/translate/v2?key=${process.env.NEXT_PUBLIC_GOOGLE_TRANSLATE_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          q: texts,
          target: lang,
          format: "text",
        }),
      }
    );

    const data = await res.json();

    const translatedData = {
      title: data.data.translations[0].translatedText,
      description: data.data.translations[1].translatedText,
      button: data.data.translations[2].translatedText,
    };

    setTranslated(translatedData);
    setLoading(false);
  };

  return (
    <main style={{ padding: 24 }}>
      <h2>Fake Data Translation Demo</h2>

      <select value={lang} onChange={(e) => setLang(e.target.value)}>
        <option value="es">Spanish</option>
        <option value="fr">French</option>
        <option value="de">German</option>
        <option value="bn">Bangla</option>
        <option value="ar">Arabic</option>
      </select>

      <br />
      <br />

      <button onClick={translateAll}>
        {loading ? "Translating..." : "Translate Fake Data"}
      </button>

      <hr />

      <h3>Original</h3>
      <p>
        <b>Title:</b> {fakeData.title}
      </p>
      <p>
        <b>Description:</b> {fakeData.description}
      </p>
      <p>
        <b>Button:</b> {fakeData.button}
      </p>

      {translated.title && (
        <>
          <h3>Translated</h3>
          <p>
            <b>Title:</b> {translated.title}
          </p>
          <p>
            <b>Description:</b> {translated.description}
          </p>
          <p>
            <b>Button:</b> {translated.button}
          </p>
        </>
      )}
    </main>
  );
}

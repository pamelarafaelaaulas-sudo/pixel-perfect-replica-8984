import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ResearchClassificationPicker } from "@/components/research-classification";

afterEach(cleanup);

it("changes the dependent choices and the existing save value, preserving custom text", () => {
  let saved = "";
  function Form() {
    const [value, setValue] = useState("");
    return <ResearchClassificationPicker value={value} onChange={(v) => { saved = v; setValue(v); }} disabled={false} onFocus={() => {}} onBlur={() => {}} />;
  }
  render(<Form />);
  const largeArea = screen.getByRole("combobox", { name: "Grande Área" });
  const subarea = screen.getByRole("combobox", { name: "Área / Subárea" });
  expect(subarea).toBeDisabled();
  fireEvent.change(largeArea, { target: { value: "BIO" } });
  expect(subarea).not.toBeDisabled();
  fireEvent.change(subarea, { target: { value: "Ecologia / Ecologia Aplicada" } });
  expect(saved).toBe("Ciências Biológicas - Ecologia / Ecologia Aplicada");
  fireEvent.change(largeArea, { target: { value: "ENG" } });
  expect(saved).toBe("Engenharias");
  expect(subarea).toHaveValue("");
  expect(screen.queryByRole("option", { name: "Ecologia Aplicada" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Outra classificação: digitar livremente" }));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Engenharias - Projeto interdisciplinar" } });
  expect(saved).toBe("Engenharias - Projeto interdisciplinar");
});
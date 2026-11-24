import eslint from "@eslint/js";
import nextPlugin from "eslint-config-next";
export default [eslint.configs.recommended, ...nextPlugin];

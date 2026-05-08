import { Fragment } from "./shared.js";
import { render, renderNewPage } from "./renderer.js";
import { useState, useEffect, useMemo, useRef, useI18n } from "./hooks.js";

const createVNode = (type, props, key) => ({
  type,
  props: props || {},
  key: key ?? null,
  el: null,
  instance: null,
});

export const h = createVNode;

export const Zetro = {
  Fragment,
  createVNode,
  h,
  jsx: createVNode,
  jsxs: createVNode,
  render,
  renderNewPage,
  useState,
  useEffect,
  useMemo,
  useRef,
  useI18n,
};

export { createVNode, render, renderNewPage, useState, useEffect, useMemo, useRef, useI18n };
export default Zetro;
export const jsx = Zetro.jsx;
export const jsxs = Zetro.jsxs;
export { Fragment };

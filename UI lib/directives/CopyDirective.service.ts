type ToastFn = (msg: string, life?: number) => void;

let positive: ToastFn | null = null;
let negative: ToastFn | null = null;

const setCopyDirectiveToast = (api: { positive: ToastFn; negative: ToastFn }): void => {
  positive = api.positive;
  negative = api.negative;
};

const copyDirectiveToast = {
  positive: (msg: string, life?: number): void => positive?.(msg, life),
  negative: (msg: string, life?: number): void => negative?.(msg, life),
};

export { setCopyDirectiveToast, copyDirectiveToast };

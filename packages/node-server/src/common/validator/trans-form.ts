/**
 * 把以下输入统一转成 undefined：
 *   undefined / null / '' / '   '（全空白字符串）
 * 其他值尝试 Number()，转不出数字就保留原值交给 @IsNumber 报错
 */
export const toOptionalNumber = ({ value }: { value: unknown }): unknown => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'string' && value.trim() === '') return undefined;
  const n = Number(value);
  return Number.isNaN(n) ? value : n;
};

// 空串 / 空白串 → undefined，其他原样
export const emptyToUndefined = ({ value }: { value: unknown }) => (typeof value === 'string' && value.trim() === '' ? undefined : value);

/** 把 'true'/'false'/'1'/'0'/1/0 都转成真正的 boolean */
export const toBoolean = ({ value }: { value: unknown }) => {
  if (value === true || value === 'true' || value === 1 || value === '1') return true;
  if (value === false || value === 'false' || value === 0 || value === '0') return false;
  return value; // 其他值原样交给 @IsBoolean 报错
};

/**
 * 数组归一化：
 *  - undefined / null / '' → undefined（配合 @IsOptional）
 *  - 单个字符串 / 单个数字 → [值]（兼容老前端偶尔传单个的情况）
 *  - 已经是数组 → 原样（元素交给 each 校验）
 *  - 逗号分隔字符串 'a,b,c' → ['a','b','c']
 */
export const toOptionalArray = ({ value }: { value: unknown }): unknown => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'string') {
    const s = value.trim();
    if (s === '') return undefined;
    // 形如 'a,b,c' → ['a','b','c']
    if (s.includes(','))
      return s
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
    return [s];
  }
  if (Array.isArray(value)) return value;
  // 单个 number / object 等 → 包成数组
  return [value];
};

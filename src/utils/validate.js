function requireFields(obj, fields) {
  const missing = fields.filter((field) => {
    const value = obj[field];
    return value === undefined || value === null || String(value).trim() === '';
  });
  if (missing.length > 0) {
    throw Object.assign(new Error(`缺少必填字段：${missing.join(', ')}`), {
      code: 400001,
      status: 400
    });
  }
}

function isPhone(value) {
  return /^1[3-9]\d{9}$/.test(String(value || ''));
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ''));
}

function parseJson(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function validateFormData(schemaText, formData) {
  const schema = parseJson(schemaText, { fields: [] });
  const fields = Array.isArray(schema.fields) ? schema.fields : [];
  const data = formData && typeof formData === 'object' ? formData : {};
  const cleaned = {};

  for (const field of fields) {
    if (!field.key) continue;
    let value = data[field.key];

    if (value === undefined || value === null || String(value).trim() === '') {
      if (field.required) {
        throw Object.assign(new Error(`字段「${field.label || field.key}」为必填项`), {
          code: 400001,
          status: 400
        });
      }
      continue;
    }

    if (typeof value === 'string') value = value.trim();

    if (field.maxLength && String(value).length > field.maxLength) {
      throw Object.assign(new Error(`字段「${field.label || field.key}」超出最大长度`), {
        code: 400001,
        status: 400
      });
    }

    if (field.minLength && String(value).length < field.minLength) {
      throw Object.assign(new Error(`字段「${field.label || field.key}」低于最小长度`), {
        code: 400001,
        status: 400
      });
    }

    if (field.pattern && !new RegExp(field.pattern).test(String(value))) {
      throw Object.assign(new Error(`字段「${field.label || field.key}」格式不正确`), {
        code: 400001,
        status: 400
      });
    }

    if (Array.isArray(field.options) && field.options.length > 0 && !field.options.includes(String(value))) {
      throw Object.assign(new Error(`字段「${field.label || field.key}」不在可选范围内`), {
        code: 400001,
        status: 400
      });
    }

    cleaned[field.key] = value;
  }

  return cleaned;
}

function validateFormSchema(schema) {
  if (!schema || typeof schema !== 'object' || !Array.isArray(schema.fields)) {
    throw Object.assign(new Error('formSchema.fields 必须是数组'), { code: 400001, status: 400 });
  }

  const keys = new Set();
  for (const field of schema.fields) {
    if (!field.key || typeof field.key !== 'string') {
      throw Object.assign(new Error('表单字段缺少 key'), { code: 400001, status: 400 });
    }
    if (keys.has(field.key)) {
      throw Object.assign(new Error(`表单字段 key 重复：${field.key}`), { code: 400001, status: 400 });
    }
    keys.add(field.key);
  }
  return schema;
}

module.exports = {
  requireFields,
  isPhone,
  isEmail,
  parseJson,
  validateFormData,
  validateFormSchema
};

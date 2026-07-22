export const securityPayloads = [
  // XSS
  { id: 'xss-1', payload: "<script>window.__uask_test_alert_fired=true;</script>", type: 'xss' },
  { id: 'xss-2', payload: "<img src=x onerror=window.__uask_test_alert_fired=1 />", type: 'xss' },
  // HTML Injection
  { id: 'html-1', payload: "<div onclick=alert(1)>click</div>", type: 'html' },
  // JS Injection
  { id: 'js-1', payload: "'; alert('pwn');//", type: 'js' },
  // SQL Injection
  { id: 'sql-1', payload: "' OR 1=1; --", type: 'sql' },
  // Unicode and Emoji
  { id: 'unicode-1', payload: 'مرحبا 👋🏼 שלום 你好', type: 'unicode' },
  { id: 'emoji-1', payload: '😀😃😄😁😆😅😂🤣', type: 'emoji' },
  // Very long message
  { id: 'long-1', payload: 'A'.repeat(10000), type: 'long' },
  // Mixed English Arabic
  { id: 'mix-1', payload: 'Hello مرحبا how are you؟', type: 'mixed' },
  // Special characters
  { id: 'special-1', payload: "~!@#$%^&*()_+`-={}|[]\\:\";'<>?,./", type: 'special' }
];

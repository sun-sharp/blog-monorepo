import { defineStore } from 'pinia';
export const useLoadingStore = defineStore('loading', {
  state: () => ({ visible: false, text: '加载中...' }),
  actions: {
    show(text = '加载中...') {
      this.text = text;
      this.visible = true;
    },
    hide() {
      this.visible = false;
    },
  },
});

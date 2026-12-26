export default defineStore("token-store", {
  unistorage: true,
  state() {
    return {
      token: "",
      expiresAt: 0,
      userId: ""
    };
  },
  actions: {
    store(token: string, expiresIn: number) {
      this.token = token;
      this.expiresAt = Date.now() + expiresIn * 1000;
    },
    setUserId(userId: string) {
      this.userId = userId;
    }
  }
});

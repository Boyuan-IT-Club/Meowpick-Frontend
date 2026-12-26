import { ContentType, HttpClient } from "@/api/http-client";
import { Course } from "@/api/Course";
import { Comment } from "@/api/Comment";
import { Teacher } from "@/api/Teacher";
import { Search } from "@/api/Search";
import { Like } from "@/api/Like";
import { Proposal } from "@/api/Proposal";
import { Auth } from "@/api/Auth";
import { ChangeLog } from "@/api/ChangeLog";
import { User } from "@/api/User";
import { StorageKeys } from "@/utils/const";
import { UniAdapter } from "uniapp-axios-adapter";
import useTokenStore from "../store/Token";
import type { AxiosRequestConfig, AxiosResponse } from "axios";

class HttpRequest<
    SecurityDataType = unknown
> extends HttpClient<SecurityDataType> {
  public CourseController = new Course(this);
  public SearchController = new Search(this);
  public CommentController = new Comment(this);
  public TeacherController = new Teacher(this);
  public ProposalController = new Proposal(this);
  public LikeController = new Like(this);
  public AuthController = new Auth(this);
  public ChangeLogController = new ChangeLog(this);
  public UserController = new User(this);
}

const api = new HttpRequest({
  paramsSerializer: (params) => {
    const parts: string[] = [];
    Object.entries(params || {}).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach(v => parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(v)}`));
      } else if (value !== undefined && value !== null && value !== '') {
        parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
      }
    });
    return parts.join('&');
  },
  baseURL: import.meta.env.VITE_SERVER_HOST_PORT,
  // wx.request 只支持 text 和 arraybuffer；传 json 时开发者工具收到响应也不会回调。
  adapter: (config) => UniAdapter({
    ...config,
    responseType: config.responseType === "arraybuffer" ? "arraybuffer" : "text"
  }),
  timeout: 3000
});

const loginPath = "/api/auth/sign_in";
const tokenHeader = import.meta.env.VITE_TOKEN_NAME || "Authorization";
const renewBeforeMs = 60_000;
let pendingLogin: Promise<void> | undefined;

async function login() {
  const verifyCode = await new Promise<string>((resolve, reject) => {
    uni.login({
      success: ({ code }) => code ? resolve(code) : reject(new Error("微信登录未返回凭证")),
      fail: reject
    });
  });
  const { data, status } = await api.request({
    path: loginPath,
    method: "POST",
    type: ContentType.Json,
    body: { authId: "wxdffc445bde3313aa", authType: "wechat", verifyCode, appId: 100 }
  });
  const session = data?.data;
  if (status !== 200 || !session?.accessToken || !(session.expiresIn > 0)) {
    throw new Error("微信登录失败，请稍后重试");
  }
  const store = useTokenStore();
  store.store(session.accessToken, session.expiresIn);
  if (session.userId) store.setUserId(session.userId);
}

export function ensureSession(force = false): Promise<void> {
  if (pendingLogin) return pendingLogin;
  const store = useTokenStore();
  if (!force && store.token && store.expiresAt > Date.now() + renewBeforeMs) {
    return Promise.resolve();
  }
  pendingLogin = login().finally(() => {
    pendingLogin = undefined;
  });
  return pendingLogin;
}

type SessionConfig = AxiosRequestConfig & { sessionRetried?: boolean };

api.instance.interceptors.request.use(async (config: SessionConfig) => {
  const headers = config.headers ||= {};
  headers["X-Xh-Env"] = uni.getStorageSync(StorageKeys.BackendEnv);
  // 登录请求不能等待自己，也不携带已被拒绝的旧凭证。
  if (config.url !== loginPath) {
    if (!config.sessionRetried) await ensureSession();
    headers[tokenHeader] = `Bearer ${useTokenStore().token}`;
  }
  return config;
});

async function retrySession(response: AxiosResponse) {
  const config: SessionConfig = response.config;
  if (config.url === loginPath || config.sessionRetried) {
    throw new Error("登录已失效，请稍后重试");
  }
  // 旧请求的响应可能在另一请求完成续期后才到达。
  if (config.headers?.[tokenHeader] === `Bearer ${useTokenStore().token}`) {
    await ensureSession(true);
  }
  config.sessionRetried = true;
  return api.instance.request(config);
}

api.instance.interceptors.response.use(
  (response) => {
    // UniAdapter 对 HTTP 401 也会 resolve，业务未登录则使用 HTTP 200。
    if (response.status === 401 || (response.status === 200 &&
        [100000001, 106000001, 106000002, 106000003].includes(Number(response.data?.code)))) {
      return retrySession(response);
    }
    return response;
  },
  (error) => {
    const response = error?.response ?? error;
    if (response?.status === 401 && response.config) return retrySession(response);
    return Promise.reject(error);
  }
);
export default api;

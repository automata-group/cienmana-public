// Cinemana Web Client API Manager
// Handles real API communication directly with Cinemana backend APIs

const ACCOUNTS_BASE = '/accounts/';
const MOVIE_API_BASE = '/api/';
const STATUSPAGE_URL = 'https://6b1m6vnfz2jk.statuspage.io/api/v2/components.json';

// Local storage keys
const STORAGE_KEY_TOKEN = 'cinemana_token';
const STORAGE_KEY_USER = 'cinemana_user';

export class CinemanaAPI {
  // 1. Fetch system status from statuspage.io
  static async getSystemStatus() {
    const response = await fetch(STATUSPAGE_URL);
    if (!response.ok) {
      throw new Error(`Failed to fetch system status: ${response.statusText}`);
    }
    const data = await response.json();
    return {
      status: data.status?.description || 'Operational',
      indicator: data.status?.indicator || 'none',
      components: (data.components || []).map(comp => ({
        name: comp.name,
        status: comp.status
      }))
    };
  }

  // 2. Fetch all movie categories
  static async getCategories() {
    const response = await fetch(`${MOVIE_API_BASE}categories`, {
      headers: { 'Cache-Control': 'no-cache' }
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch categories: ${response.statusText}`);
    }
    return await response.json();
  }

  // 3. Fetch newly added videos / catalog
  static async getNewlyAdded(parentalLevel = "0") {
    const response = await fetch(`${MOVIE_API_BASE}newlyVideosItems/level/${parentalLevel}/offset/12/`);
    if (!response.ok) {
      throw new Error(`Failed to fetch catalog: ${response.statusText}`);
    }
    return await response.json();
  }

  // 4. Fetch Banner Movies
  static async getBanners(parentalLevel = "0") {
    const response = await fetch(`${MOVIE_API_BASE}banner/level/${parentalLevel}`, {
      headers: { 'Cache-Control': 'no-cache' }
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch banners: ${response.statusText}`);
    }
    return await response.json();
  }

  // 5. Search Movies with advanced options
  static async searchMovies(query, categoryId = "", year = "", type = "", parentalLevel = "0") {
    const url = new URL(`${window.location.origin}${MOVIE_API_BASE}AdvancedSearch`);
    url.searchParams.append('videoTitle', query || '');
    url.searchParams.append('category_id', categoryId || '');
    url.searchParams.append('year', year || '');
    url.searchParams.append('type', type || '');
    url.searchParams.append('level', parentalLevel);
    url.searchParams.append('page', '1');

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`Search failed: ${response.statusText}`);
    }
    return await response.json();
  }

  // 6. Fetch specific movie transcode video file URLs
  static async getTranscodeFiles(videoId) {
    const response = await fetch(`${MOVIE_API_BASE}transcoddedFiles/id/${videoId}`, {
      headers: { 'Cache-Control': 'no-cache' }
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch transcode files: ${response.statusText}`);
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      return data;
    }
    return data.map(file => {
      if (file.videoUrl) {
        if (file.videoUrl.includes('https://cdn.cee.buzz')) {
          file.videoUrl = file.videoUrl.replace('https://cdn.cee.buzz', window.location.origin + '/video-proxy');
        } else if (file.videoUrl.includes('http://cdn.cee.buzz')) {
          file.videoUrl = file.videoUrl.replace('http://cdn.cee.buzz', window.location.origin + '/video-proxy');
        } else if (file.videoUrl.includes('cdn.cee.buzz')) {
          file.videoUrl = file.videoUrl.replace('cdn.cee.buzz', window.location.host + '/video-proxy');
        }
      }
      return file;
    });
  }

  // 6b. Fetch specific movie details including translation files
  static async getVideoInfo(videoId) {
    const response = await fetch(`${MOVIE_API_BASE}allVideoInfo/id/${videoId}`, {
      headers: { 'Cache-Control': 'no-cache' }
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch video details: ${response.statusText}`);
    }
    const data = await response.json();
    if (data.translations && Array.isArray(data.translations)) {
      data.translations.forEach(trans => {
        if (trans.file) {
          if (trans.file.includes('https://cnth2.cee.buzz')) {
            trans.file = trans.file.replace('https://cnth2.cee.buzz', window.location.origin + '/subtitle-proxy');
          } else if (trans.file.includes('http://cnth2.cee.buzz')) {
            trans.file = trans.file.replace('http://cnth2.cee.buzz', window.location.origin + '/subtitle-proxy');
          } else if (trans.file.includes('cnth2.cee.buzz')) {
            trans.file = trans.file.replace('cnth2.cee.buzz', window.location.host + '/subtitle-proxy');
          } else if (trans.file.includes('https://cdn.cee.buzz')) {
            trans.file = trans.file.replace('https://cdn.cee.buzz', window.location.origin + '/video-proxy');
          } else if (trans.file.includes('cdn.cee.buzz')) {
            trans.file = trans.file.replace('cdn.cee.buzz', window.location.host + '/video-proxy');
          }
        }
      });
    }
    return data;
  }



  // 7. Get comments
  static async getComments(videoId) {
    const response = await fetch(`${MOVIE_API_BASE}videoComment/id/${videoId}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch comments: ${response.statusText}`);
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      return [];
    }
    return data.map(c => ({
      name: c.mitgliedName || 'عضو سينمانا',
      date: c.commentDate || '',
      text: c.comment || ''
    }));
  }

  // 8. Add user comment
  static async addComment(videoId, userName, commentText, token = "") {
    const user = this.getLoggedUser();
    const userId = user ? user.userId : "";
    const authToken = token || (user ? user.bearerToken : "");
    if (!userId || !authToken) {
      throw new Error("يجب تسجيل الدخول لإضافة تعليق.");
    }
    const response = await fetch(`${MOVIE_API_BASE}addComment/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Bearer ${authToken}`
      },
      body: new URLSearchParams({
        id: userId,
        videoId: videoId,
        comment: commentText
      })
    });
    if (!response.ok) {
      throw new Error(`Failed to add comment: ${response.statusText}`);
    }
    return await response.json();
  }

  // 9. Authenticate User (Identity endpoint)
  static async login(username, password) {
    const tokenResponse = await fetch(`${ACCOUNTS_BASE}core/connect/token`, {
      method: 'POST',
      headers: {
        'Authorization': 'Basic U2hhYmFrYXR5Lk1vYmlsZTpzZWNyZXQ=',
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        username: username,
        password: password,
        scope: 'openid email offline_access earthlink.profile fileservice songster',
        grant_type: 'password'
      })
    });

    if (!tokenResponse.ok) {
      const errData = await tokenResponse.json().catch(() => ({}));
      throw new Error(errData.error_description || errData.error || 'اسم المستخدم أو كلمة المرور غير صحيحة');
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    const userInfoResponse = await fetch(`${ACCOUNTS_BASE}core/connect/userinfo`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });

    if (!userInfoResponse.ok) {
      throw new Error('فشل جلب معلومات المستخدم بعد المصادقة');
    }

    const userInfo = await userInfoResponse.json();

    const user = {
      userId: userInfo.sub,
      username: userInfo.preferred_username || userInfo.name || username,
      email: userInfo.email,
      firstName: userInfo.FirstName || userInfo.name || "",
      lastName: userInfo.LastName || "",
      avatar: userInfo.PictureSmall || userInfo.PictureLarge || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop",
      bearerToken: accessToken
    };

    localStorage.setItem(STORAGE_KEY_TOKEN, accessToken);
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
    return { success: true, user };
  }

  // 10. Generate TV authentication user code (Device Flow simulation)
  static generateTvAuthCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  static getLoggedUser() {
    const user = localStorage.getItem(STORAGE_KEY_USER);
    return user ? JSON.parse(user) : null;
  }

  static logout() {
    localStorage.removeItem(STORAGE_KEY_TOKEN);
    localStorage.removeItem(STORAGE_KEY_USER);
  }
}

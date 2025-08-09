// Firebase設定
const firebaseConfig = {
    apiKey: "AIzaSyChB7eBjMaX_lRpfIgUxQDi39Qh82R4oyQ",
    authDomain: "sandbox-35d1d.firebaseapp.com",
    projectId: "sandbox-35d1d",
    storageBucket: "sandbox-35d1d.appspot.com",
    messagingSenderId: "906287459396",
    appId: "1:906287459396:web:c931c95d943157cae36011",
    measurementId: "G-LE2Q0XC7B6"
};

// Firebaseの初期化
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// アプリ名
const APP_NAME = '野獣先輩ホームページ';

// コレクションのパス
const BASE_PATH = `pracClass/fujikosan1117/apps/${APP_NAME}`;

// 初期データの設定
async function initializeData() {
    const appDoc = db.doc(BASE_PATH);
    const docSnapshot = await appDoc.get();
    
    if (!docSnapshot.exists) {
        await appDoc.set({
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            visitorCount: 0,
            ikisugiCount: 0
        });
        
        // 初期の名言を追加
        const quotesRef = appDoc.collection('quotes');
        const initialQuotes = [
            "まずうちさぁ、屋上あんだけど、焼いてかない？",
            "24歳、学生です",
            "いいよ！こいよ！",
            "やりますねぇ！",
            "ンアーッ！"
        ];
        
        for (const quote of initialQuotes) {
            await quotesRef.add({
                text: quote,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        }
    }
    
    // 訪問者数を増やす
    await appDoc.update({
        visitorCount: firebase.firestore.FieldValue.increment(1)
    });
}

// 訪問者数のリアルタイム更新
function watchVisitorCount() {
    db.doc(BASE_PATH).onSnapshot((doc) => {
        if (doc.exists) {
            const data = doc.data();
            document.getElementById('visitor-count').textContent = data.visitorCount || 0;
        }
    });
}

// 名言のリアルタイム更新
function watchQuotes() {
    const quotesRef = db.collection(`${BASE_PATH}/quotes`);
    
    quotesRef.orderBy('createdAt', 'desc').onSnapshot((snapshot) => {
        const quotesList = document.getElementById('quotes-list');
        quotesList.innerHTML = '';
        
        snapshot.forEach((doc) => {
            const quote = doc.data();
            const quoteDiv = document.createElement('div');
            quoteDiv.className = 'quote-item';
            quoteDiv.textContent = quote.text;
            quotesList.appendChild(quoteDiv);
        });
    });
}

// コメントのリアルタイム更新
function watchComments() {
    const commentsRef = db.collection(`${BASE_PATH}/comments`);
    
    commentsRef.orderBy('createdAt', 'desc').limit(50).onSnapshot((snapshot) => {
        const commentsList = document.getElementById('comments-list');
        commentsList.innerHTML = '';
        
        snapshot.forEach((doc) => {
            const comment = doc.data();
            const commentDiv = document.createElement('div');
            commentDiv.className = 'comment-item';
            
            const headerDiv = document.createElement('div');
            headerDiv.className = 'comment-header';
            
            const nameSpan = document.createElement('span');
            nameSpan.className = 'comment-name';
            nameSpan.textContent = comment.name || '名無し';
            
            const dateSpan = document.createElement('span');
            dateSpan.className = 'comment-date';
            const date = comment.createdAt ? comment.createdAt.toDate() : new Date();
            dateSpan.textContent = formatDate(date);
            
            headerDiv.appendChild(nameSpan);
            headerDiv.appendChild(dateSpan);
            
            const textP = document.createElement('p');
            textP.textContent = comment.text;
            
            commentDiv.appendChild(headerDiv);
            commentDiv.appendChild(textP);
            
            commentsList.appendChild(commentDiv);
        });
    });
}

// 野獣先輩の実際の名言リスト（検証用）
const VALID_QUOTES = [
    "まずうちさぁ、屋上あんだけど、焼いてかない？",
    "24歳、学生です",
    "いいよ！こいよ！",
    "やりますねぇ！",
    "ンアーッ！",
    "お待たせ！アイスティーしかなかったけどいいかな？",
    "冷えてるか〜？",
    "はっきりわかんだね",
    "そうだよ（便乗）",
    "じゃけん夜行きましょうね〜",
    "おっ、大丈夫か大丈夫か？",
    "見とけよ見とけよ〜",
    "すごいと思うんですけど（名推理）",
    "ファッ！？",
    "あぁ＾〜いいっすね〜",
    "こ↑こ↓",
    "ああ＾〜もう",
    "王道を征く",
    "あくしろよ",
    "暴れんなよ…暴れんな…"
];

// 名言の類似度をチェック（部分一致や類似表現を許可）
function isValidQuote(inputText) {
    const normalizedInput = inputText.toLowerCase().replace(/[！？〜ー]/g, '').replace(/\s/g, '');
    
    // 完全一致チェック
    if (VALID_QUOTES.some(quote => quote === inputText)) {
        return true;
    }
    
    // 部分一致や類似チェック
    return VALID_QUOTES.some(quote => {
        const normalizedQuote = quote.toLowerCase().replace(/[！？〜ー]/g, '').replace(/\s/g, '');
        
        // 入力が実際の名言の一部である場合
        if (normalizedQuote.includes(normalizedInput) || normalizedInput.includes(normalizedQuote)) {
            return true;
        }
        
        // キーワードベースのチェック
        const keywords = ['屋上', 'アイスティー', '24歳', '学生', 'いいよ', 'こいよ', 'やりますね', '冷えてる', 'わかんだね', '大丈夫か', '見とけよ', 'いいっすね', 'こ↑こ↓', '暴れんな'];
        return keywords.some(keyword => normalizedInput.includes(keyword));
    });
}

// 名言を追加
async function addQuote() {
    const input = document.getElementById('new-quote');
    const text = input.value.trim();
    
    if (!text) {
        alert('名言を入力してください');
        return;
    }
    
    // 名言の検証
    if (!isValidQuote(text)) {
        alert('それは野獣先輩の名言ではありません！\n本物の名言を入力してください。');
        return;
    }
    
    const quotesRef = db.collection(`${BASE_PATH}/quotes`);
    
    try {
        await quotesRef.add({
            text: text,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        input.value = '';
    } catch (error) {
        console.error('Error adding quote:', error);
        alert('名言の追加に失敗しました');
    }
}

// コメントを追加
async function addComment() {
    const nameInput = document.getElementById('comment-name');
    const textInput = document.getElementById('comment-text');
    
    const name = nameInput.value.trim();
    const text = textInput.value.trim();
    
    if (!text) {
        alert('コメントを入力してください');
        return;
    }
    
    const commentsRef = db.collection(`${BASE_PATH}/comments`);
    
    try {
        await commentsRef.add({
            name: name || '名無し',
            text: text,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        nameInput.value = '';
        textInput.value = '';
    } catch (error) {
        console.error('Error adding comment:', error);
        alert('コメントの投稿に失敗しました');
    }
}

// 日付フォーマット
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${year}/${month}/${day} ${hours}:${minutes}`;
}

// イキスギカウントのリアルタイム更新
function watchIkisugiCount() {
    let previousCount = 0;
    
    db.doc(BASE_PATH).onSnapshot((doc) => {
        if (doc.exists) {
            const data = doc.data();
            const currentCount = data.ikisugiCount || 0;
            document.getElementById('ikisugi-count').textContent = currentCount;
            
            // 100の倍数チェック（前回から今回で100の倍数を超えた場合）
            if (currentCount > previousCount && currentCount % 100 === 0 && currentCount > 0) {
                createNgahEffect();
            }
            
            previousCount = currentCount;
        }
    });
}

// ンァーっ！！エフェクトを作成
function createNgahEffect() {
    const ngahText = document.createElement('div');
    ngahText.className = 'ngah-effect';
    ngahText.textContent = 'ンァーっ！！';
    
    document.body.appendChild(ngahText);
    
    // アニメーション終了後に削除
    setTimeout(() => {
        ngahText.remove();
    }, 3000);
}

// イキスギカウントを増やす
async function incrementIkisugi() {
    const button = document.getElementById('ikisugi-btn');
    
    // ボタンにアニメーションクラスを追加
    button.classList.add('ikisugi-animation');
    
    // イクッ！エフェクトを作成
    createIkuEffect(button);
    
    try {
        // 連打可能にするため、非同期で更新
        db.doc(BASE_PATH).update({
            ikisugiCount: firebase.firestore.FieldValue.increment(1)
        });
        
        // アニメーション後にクラスを削除
        setTimeout(() => {
            button.classList.remove('ikisugi-animation');
        }, 300);
    } catch (error) {
        console.error('Error incrementing ikisugi:', error);
        button.classList.remove('ikisugi-animation');
    }
}

// イクッ！エフェクトを作成
function createIkuEffect(button) {
    const ikuText = document.createElement('div');
    ikuText.className = 'iku-effect';
    ikuText.textContent = 'ｲｸｯ!';
    
    // ランダムな位置と角度を設定
    const angle = Math.random() * 360;
    const distance = 100 + Math.random() * 50;
    const x = Math.cos(angle * Math.PI / 180) * distance;
    const y = Math.sin(angle * Math.PI / 180) * distance;
    
    ikuText.style.setProperty('--x', x + 'px');
    ikuText.style.setProperty('--y', y + 'px');
    ikuText.style.setProperty('--rotation', (Math.random() - 0.5) * 60 + 'deg');
    
    // ボタンの親要素に追加
    button.parentElement.appendChild(ikuText);
    
    // アニメーション終了後に削除
    setTimeout(() => {
        ikuText.remove();
    }, 1000);
}

// ページ読み込み時の初期化
document.addEventListener('DOMContentLoaded', async () => {
    await initializeData();
    watchVisitorCount();
    watchIkisugiCount();
    watchQuotes();
    watchComments();
});
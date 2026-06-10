let currentUser = null;

// ገጹ ሲከፈት መጀመሪያ ቼክ ማድረግ
document.addEventListener("DOMContentLoaded", () => {
    const savedUser = localStorage.getItem("social_user");
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showMainFeed();
    } else {
        toggleAuthForm(true);
    }
});

function toggleAuthForm(isLogin) {
    document.getElementById("login-box").classList.toggle("hidden", !isLogin);
    document.getElementById("register-box").classList.toggle("hidden", isLogin);
}

// 👤 1. ተጠቃሚ መመዝገብ
function registerUser() {
    const username = document.getElementById("reg-username").value;
    const email = document.getElementById("reg-email").value;
    const password = document.getElementById("reg-password").value;

    fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password })
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message);
        if (data.success) toggleAuthForm(true);
    });
}

// 🔑 2. ተጠቃሚ ማግባት (Login)
function loginUser() {
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message);
        if (data.success) {
            currentUser = data.user;
            localStorage.setItem("social_user", JSON.stringify(currentUser));
            showMainFeed();
        }
    });
}

function showMainFeed() {
    document.getElementById("auth-container").classList.add("hidden");
    document.getElementById("main-container").classList.remove("hidden");
    document.getElementById("welcome-user").innerText = `ሰላም፣ ${currentUser.username} 👋`;
    fetchPosts();
}

function logoutUser() {
    localStorage.removeItem("social_user");
    currentUser = null;
    document.getElementById("main-container").classList.add("hidden");
    document.getElementById("auth-container").classList.remove("hidden");
    toggleAuthForm(true);
}

// 📝 3. አዲስ ፖስት መጫን (እዚህ ጋ .value በትክክል ተስተካክሏል)
function createPost() {
    const content = document.getElementById("post-content").value;
    const image = document.getElementById("post-image").value;

    if (!content) return alert("እባክዎ መጀመሪያ የሆነ ነገር ይጻፉ!");

    fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: currentUser.id, content, image })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            document.getElementById("post-content").value = "";
            document.getElementById("post-image").value = "";
            fetchPosts();
        }
    });
}

// 📜 4. ሁሉንም ፖስቶች ከባክአንድ አምጥቶ መደርደር (የምስሉ ማሳያ እዚህ ጋ ተስተካክሏል)
function fetchPosts() {
    fetch("/api/posts")
    .then(res => res.json())
    .then(posts => {
        const feed = document.getElementById("posts-feed");
        feed.innerHTML = "";

        posts.forEach(post => {
            const date = new Date(post.created_at).toLocaleString();
            
            // የምስል ሊንክ ካለ <img> ታግ ይፈጥራል፣ ከሌለ ባዶ ይተዋል
            let postImg = (post.image && post.image.trim() !== "") ? `<img src="${post.image}" alt="Post Image" style="width:100%; max-height:350px; object-fit:cover; border-radius:6px; margin-top:10px;">` : '';

            const postCard = document.createElement("div");
            postCard.className = "post-card";
            postCard.innerHTML = `
                <div class="post-header">
                    @${post.username} <span class="post-time">${date}</span>
                </div>
                <div class="post-content">${post.content}</div>
                ${postImg} 
                
                <div class="comment-section">
                    <div id="comments-box-${post.id}">ኮሜንቶች በመጫን ላይ...</div>
                    <div class="comment-input-box">
                        <input type="text" id="comment-text-${post.id}" placeholder="አስተያየት ይጻፉ...">
                        <button onclick="addComment(${post.id})">ላክ</button>
                    </div>
                </div>
            `;
            feed.appendChild(postCard);
            fetchComments(post.id);
        });
    });
}

// 💬 5. የፖስት ኮሜንቶችን ማምጣት
function fetchComments(postId) {
    fetch(`/api/posts/${postId}/comments`)
    .then(res => res.json())
    .then(comments => {
        const commentBox = document.getElementById(`comments-box-${postId}`);
        commentBox.innerHTML = "";
        
        if(comments.length === 0) {
            commentBox.innerHTML = `<p style="font-size:12px; color:#888;">ምንም አስተያየት የለም</p>`;
            return;
        }

        comments.forEach(c => {
            commentBox.innerHTML += `
                <div class="comment"><b>@${c.username}:</b> ${c.comment_text}</div>
            `;
        });
    });
}

// 💬 6. አዲስ ኮሜንት መጨመር
function addComment(postId) {
    const textInput = document.getElementById(`comment-text-${postId}`);
    const comment_text = textInput.value;

    if (!comment_text) return alert("ባዶ አስተያየት መላክ አይቻልም!");

    fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ post_id: postId, user_id: currentUser.id, comment_text })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            textInput.value = "";
            fetchComments(postId);
        }
    });
}
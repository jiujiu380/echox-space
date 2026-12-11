import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { Avatar, EmptyState, LevelBadge, Metric, PageHeader, RolePill, Screen } from "../../components/ui";
import { api } from "../../lib/api";
import { useApp } from "../../lib/app-context";
import { compact, fullDate, timeAgo } from "../../lib/format";
import { useTheme } from "../../lib/theme-context";
import { useToast } from "../../lib/toast";
import type { Comment, Post } from "../../lib/types";

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const toast = useToast();
  const { home, comments, toggleLike, addComment, user, online } = useApp();
  const basePost = home.posts.find((item) => String(item.id) === String(id));
  const [remotePost, setRemotePost] = useState<Post | null>(null);
  const [remoteComments, setRemoteComments] = useState<Comment[] | null>(null);
  const post = remotePost ?? basePost;
  const list = remoteComments ?? comments.filter((c) => String(c.postId) === String(id));
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!online || !id) return;
    let alive = true;
    api
      .postDetail(Number(id))
      .then((res) => {
        if (!alive) return;
        setRemotePost(res.post);
        setRemoteComments(res.comments);
        api.addHistory("post", res.post.id, res.post.content.slice(0, 40)).catch(() => {});
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id, online]);

  if (!post) {
    return (
      <Screen edges={["top", "bottom"]}>
        <PageHeader title="帖子" />
        <EmptyState icon="alert-circle-outline" title="这条回声已不在了" desc="它可能被作者删除，或仍在审核中。" />
      </Screen>
    );
  }

  const onLike = () => {
    if (!post) return;
    toggleLike(post.id);
    if (remotePost) {
      const liked = !remotePost.liked;
      setRemotePost({ ...remotePost, liked, likes: Math.max(0, remotePost.likes + (liked ? 1 : -1)) });
    }
  };

  const send = async () => {
    if (!post || !text.trim() || sending) return;
    setSending(true);
    const body = text.trim();
    if (remoteComments) {
      const local: Comment = {
        id: Date.now(),
        postId: post.id,
        author: user,
        content: body,
        createdAt: new Date().toISOString(),
        ipProvince: "本机",
        likes: 0
      };
      setRemoteComments([...remoteComments, local]);
      if (remotePost) setRemotePost({ ...remotePost, commentCount: remotePost.commentCount + 1 });
    }
    await addComment(post.id, body);
    setText("");
    setSending(false);
    toast.show("评论已发布", "chatbubble-ellipses-outline");
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <PageHeader
          title={post.board.name}
          subtitle={fullDate(post.createdAt) + " · 来自" + post.ipProvince}
          right={
            <Pressable
              onPress={() => Share.share({ message: post.content + " —— 回声空间" }).catch(() => {})}
              style={{
                width: 38,
                height: 38,
                borderRadius: 0,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.surface,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: colors.line
              }}
            >
              <Ionicons name="share-social-outline" size={17} color={colors.ink} />
            </Pressable>
          }
        />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
          <View style={{ paddingHorizontal: 18, paddingTop: 4 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Avatar user={post.author} size={46} />
              <View style={{ flex: 1, marginLeft: 11 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={{ fontSize: 14.5, fontWeight: "700", color: colors.ink }}>{post.author.name}</Text>
                  <LevelBadge level={post.author.level} />
                  <RolePill role={post.author.role} title={post.author.title} />
                </View>
                <Text style={{ fontSize: 10.5, color: colors.faint, marginTop: 3 }}>
                  {fullDate(post.createdAt)} 来自{post.ipProvince}
                </Text>
              </View>
              <Pressable
                onPress={() => toast.show("关注功能即将开放", "person-add-outline")}
                style={{
                  paddingHorizontal: 12,
                  height: 30,
                  borderRadius: 0,
                  borderWidth: 1,
                  borderColor: colors.line,
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <Text style={{ fontSize: 11, color: colors.sub }}>关注</Text>
              </Pressable>
            </View>

            <Text style={{ fontSize: 15.2, lineHeight: 25, color: colors.ink, marginTop: 18 }}>{post.content}</Text>

            {post.images.map((img, index) => (
              <View key={index} style={{ marginTop: 12, borderRadius: 0, overflow: "hidden", backgroundColor: colors.surfaceAlt }}>
                <View style={{ width: "100%", aspectRatio: 4 / 3 }}>
                  <Image
                    source={typeof img === "string" ? { uri: img } : img}
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                  />
                </View>
              </View>
            ))}

            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16 }}>
              <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 0, backgroundColor: colors.brandSoft }}>
                <Text style={{ fontSize: 10.5, color: colors.brand, fontWeight: "600" }}># {post.board.name}</Text>
              </View>
              <View style={{ flex: 1 }} />
              <Metric icon="eye-outline" text={compact(post.views) + " 浏览"} />
            </View>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 16,
                paddingVertical: 12,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderColor: colors.line
              }}
            >
              <Pressable onPress={onLike} style={{ flexDirection: "row", alignItems: "center", gap: 6, marginRight: 26 }}>
                <Ionicons name={post.liked ? "heart" : "heart-outline"} size={20} color={post.liked ? colors.danger : colors.sub} />
                <Text style={{ fontSize: 12.5, color: post.liked ? colors.danger : colors.sub }}>{compact(post.likes)}</Text>
              </Pressable>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Ionicons name="chatbubble-outline" size={18} color={colors.sub} />
                <Text style={{ fontSize: 12.5, color: colors.sub }}>{post.commentCount}</Text>
              </View>
              <View style={{ flex: 1 }} />
              <Text style={{ fontSize: 10.5, color: colors.faint }}>回声空间 · 广场</Text>
            </View>

            <View style={{ marginTop: 18 }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: colors.ink }}>评论 {post.commentCount}</Text>
              <View style={{ marginTop: 12, gap: 16 }}>
                {list.length ? (
                  list.map((comment) => (
                    <View key={comment.id} style={{ flexDirection: "row" }}>
                      <Avatar user={comment.author} size={32} />
                      <View style={{ flex: 1, marginLeft: 9 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                          <Text style={{ fontSize: 12, fontWeight: "600", color: colors.ink }}>{comment.author.name}</Text>
                          <LevelBadge level={comment.author.level} small />
                          <Text style={{ fontSize: 9.5, color: colors.faint }}>{timeAgo(comment.createdAt)}</Text>
                        </View>
                        <Text style={{ fontSize: 13, lineHeight: 20.5, color: colors.ink, marginTop: 4 }}>
                          {comment.replyTo ? <Text style={{ color: colors.brand }}>回复 @{comment.replyTo}：</Text> : null}
                          {comment.content}
                        </Text>
                        <View style={{ flexDirection: "row", gap: 14, marginTop: 6 }}>
                          <Text style={{ fontSize: 9.5, color: colors.faint }}>来自{comment.ipProvince}</Text>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                            <Ionicons name="heart-outline" size={11} color={colors.faint} />
                            <Text style={{ fontSize: 9.5, color: colors.faint }}>{comment.likes}</Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  ))
                ) : (
                  <View style={{ alignItems: "center", paddingVertical: 26 }}>
                    <Text style={{ fontSize: 12, color: colors.faint }}>还没有评论，来留下第一句回声吧。</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </ScrollView>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 9,
            paddingHorizontal: 14,
            paddingTop: 10,
            paddingBottom: 8,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.line,
            backgroundColor: colors.surface
          }}
        >
          <Avatar user={user} size={30} />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="说点什么…"
            placeholderTextColor={colors.faint}
            style={{
              flex: 1,
              height: 38,
              borderRadius: 0,
              backgroundColor: colors.surfaceAlt,
              paddingHorizontal: 14,
              fontSize: 13,
              color: colors.ink
            }}
            onSubmitEditing={send}
            returnKeyType="send"
          />
          <Pressable
            onPress={send}
            disabled={!text.trim()}
            style={{
              width: 38,
              height: 38,
              borderRadius: 0,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: text.trim() ? colors.brand : colors.surfaceAlt
            }}
          >
            <Ionicons name="arrow-up" size={18} color={text.trim() ? "#FFFFFF" : colors.faint} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

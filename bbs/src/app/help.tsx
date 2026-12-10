import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { PageHeader, Screen } from "../components/ui";
import { useApp } from "../lib/app-context";
import { useTheme } from "../lib/theme-context";
import { useToast } from "../lib/toast";

const FAQ = [
  {
    q: "如何发布帖子或上传源码？",
    a: "在首页右下角或我的上传页面进入发布入口。提交后需要经过审核，审核通过后会出现在广场或源码空间。"
  },
  {
    q: "为什么我的帖子显示「审核中」？",
    a: "社区内容会由审核员进行人工复核，通常在 24 小时内完成。你可以在消息 → 审核中查看进度。"
  },
  {
    q: "回声币可以提现吗？",
    a: "回声币是站内积分，提现规则与额度由站点管理员配置。进入我的钱包可以查看可提现数量与记录。"
  },
  {
    q: "VIP 权益从什么时候开始计算？",
    a: "支付成功或管理员确认后立即生效，有效期按购买的套餐天数顺延。已开通的会员可以在会员权益页查看到期时间。"
  },
  {
    q: "如何成为审核员？",
    a: "审核员由管理员在网页端后台设置。成为审核员后，可以在我的 → 管理中心通过三重验证进入审核队列。"
  }
];

export default function HelpScreen() {
  const { colors } = useTheme();
  const toast = useToast();
  const { home } = useApp();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <Screen edges={["top", "bottom"]}>
      <PageHeader title="帮助与反馈" subtitle="遇到问题，先在这里找找答案" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: 36 }}>
        <View style={{ borderRadius: 20, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingHorizontal: 16 }}>
          {FAQ.map((item, index) => {
            const active = open === index;
            return (
              <View key={item.q} style={{ borderBottomWidth: index === FAQ.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: colors.line }}>
                <Pressable onPress={() => setOpen(active ? null : index)} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 15, gap: 10 }}>
                  <Text style={{ fontSize: 10, color: colors.brand, fontWeight: "700" }}>0{index + 1}</Text>
                  <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 19, color: colors.ink, fontWeight: "500" }}>{item.q}</Text>
                  <Ionicons name={active ? "remove" : "add"} size={16} color={colors.faint} />
                </Pressable>
                {active ? (
                  <Text style={{ fontSize: 11.5, lineHeight: 19, color: colors.sub, paddingBottom: 15, paddingLeft: 22, paddingRight: 6 }}>{item.a}</Text>
                ) : null}
              </View>
            );
          })}
        </View>

        <Text style={{ fontSize: 13.5, fontWeight: "700", color: colors.ink, marginTop: 22, marginBottom: 10 }}>联系我们</Text>
        <Pressable
          onPress={() => {
            if (home.config.serviceLink) Linking.openURL(home.config.serviceLink).catch(() => {});
            else toast.show("客服联系方式由管理员配置", "headset-outline");
          }}
          style={{
            flexDirection: "row",
            alignItems: "center",
            padding: 16,
            borderRadius: 18,
            backgroundColor: colors.brandSoft,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.brandGhost
          }}
        >
          <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="headset-outline" size={19} color={colors.brand} />
          </View>
          <View style={{ flex: 1, marginLeft: 11 }}>
            <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>{home.config.customerService}</Text>
            <Text style={{ fontSize: 9.5, color: colors.sub, marginTop: 3 }}>工作日 10:00 - 19:00 · 通常 2 小时内回复</Text>
          </View>
          <Ionicons name="chevron-forward" size={14} color={colors.brand} />
        </Pressable>

        <Pressable
          onPress={() => Linking.openURL("mailto:hello@echox.space?subject=回声空间反馈").catch(() => toast.show("邮件应用打开失败", "mail-outline"))}
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginTop: 10,
            padding: 16,
            borderRadius: 18,
            backgroundColor: colors.surface,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.line
          }}
        >
          <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="mail-outline" size={18} color={colors.sub} />
          </View>
          <View style={{ flex: 1, marginLeft: 11 }}>
            <Text style={{ fontSize: 12.5, fontWeight: "600", color: colors.ink }}>邮件反馈</Text>
            <Text style={{ fontSize: 9.5, color: colors.faint, marginTop: 3 }}>hello@echox.space</Text>
          </View>
          <Ionicons name="chevron-forward" size={14} color={colors.faint} />
        </Pressable>

        <View style={{ marginTop: 22, padding: 16, borderRadius: 18, backgroundColor: colors.surfaceAlt }}>
          <Text style={{ fontSize: 10.5, lineHeight: 18, color: colors.faint }}>
            提交反馈时，请附上账号 UID 与问题截图，能帮助我们更快定位。涉及账号安全的申诉，请直接联系客服。
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

import { Box, Flex, Switch, Text, VStack } from "@chakra-ui/react";
import { motion } from "framer-motion";
import type { Group } from "../../shared/types";
import { FaStar } from "react-icons/fa6";
import { groupIcons, fallbackIcon } from "../icons";
import { t } from "../i18n";

interface Props {
  groups: (Group & { count: number; on: number })[];
  current: string;
  onSelect(id: string): void;
  advanced: boolean;
  onAdvanced(on: boolean): void;
}

export function Sidebar({ groups, current, onSelect, advanced, onAdvanced }: Props) {
  return (
    <VStack align="stretch" gap="1" w="250px" flexShrink={0} p="4" pt="6"
            bg="glass" borderRightWidth="1px" borderColor="glassBorder" backdropFilter="blur(24px)"
            position="relative" zIndex={1}>
      <Flex align="center" gap="3" px="3" pb="5">
        <motion.div
          initial={{ rotate: -180, scale: 0 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 160, damping: 12 }}
        >
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 60, repeat: Infinity, ease: "linear" }}>
            <Box w="9" h="9" rounded="full" display="grid" placeItems="center" color="#1a1300"
                 style={{ background: "radial-gradient(circle at 35% 30%, #fff3c4, #f5c66b 45%, #b7791f)",
                          boxShadow: "0 0 18px 4px rgba(245,198,107,0.45)" }}>
              <FaStar size={16} />
            </Box>
          </motion.div>
        </motion.div>
        <Box>
          <Text fontWeight="semibold" lineHeight="1.1">VictoriOS Hub</Text>
          <Text fontSize="xs" color="fg.muted">{t("tagline")}</Text>
        </Box>
      </Flex>
      {groups.map((g, i) => {
        const Icon = groupIcons[g.id] ?? fallbackIcon;
        const active = g.id === current;
        return (
          <motion.div
            key={g.id}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 * i, type: "spring", stiffness: 260, damping: 24 }}
          >
            <Box as="button" position="relative" w="full" textAlign="left" px="3" py="2.5" rounded="lg"
                 color={active ? "fg" : "fg.muted"} _hover={{ color: "fg", bg: "bg.muted/50" }}
                 transition="color 0.2s" onClick={() => onSelect(g.id)} cursor="pointer">
              {active && (
                <motion.div
                  layoutId="sidebar-active"
                  style={{ position: "absolute", inset: 0, borderRadius: 10 }}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                >
                  <Box position="absolute" inset="0" rounded="lg" bg="rgba(245,198,107,0.10)" borderWidth="1px"
                       borderColor="rgba(245,198,107,0.28)" />
                  <Box position="absolute" left="0" top="20%" bottom="20%" w="3px" rounded="full" bg="accent"
                       boxShadow="0 0 10px 2px rgba(245,198,107,0.6)" />
                </motion.div>
              )}
              <Flex position="relative" align="center" gap="3">
                <Icon size={16} />
                <Text flex="1" fontSize="sm" fontWeight={active ? "semibold" : "medium"}>{g.name}</Text>
                {g.on > 0 && (
                  <Text fontSize="xs" color="fg.muted" fontVariantNumeric="tabular-nums">{g.on}/{g.count}</Text>
                )}
              </Flex>
            </Box>
          </motion.div>
        );
      })}
      <Box flex="1" />
      <Box px="3" pt="3" borderTopWidth="1px" borderColor="glassBorder">
        <Switch.Root size="sm" colorPalette="purple" checked={advanced} onCheckedChange={(d) => onAdvanced(d.checked)}>
          <Switch.HiddenInput />
          <Switch.Control><Switch.Thumb /></Switch.Control>
          <Switch.Label fontSize="sm">{t("advanced")}</Switch.Label>
        </Switch.Root>
        <Text fontSize="xs" color="fg.subtle" mt="1">{t("advancedHint")}</Text>
      </Box>
    </VStack>
  );
}

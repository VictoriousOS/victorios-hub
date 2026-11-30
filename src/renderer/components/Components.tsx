import { Badge, Box, Checkbox, Flex, Text } from "@chakra-ui/react";
import { motion } from "framer-motion";
import type { Component, Feature } from "../../shared/types";
import { t } from "../i18n";

const kindColor: Record<Component["kind"], string> = {
  apt: "blue", deb: "cyan", flatpak: "purple", script: "orange", repo: "gray",
};

/** Advanced mode: a feature's parts, each with its own box. A part that was on the system
 *  before the feature can't be removed from here (only what the feature added is). */
export function Components({ feature, wanted, onToggle }: {
  feature: Feature;
  wanted: Record<string, boolean>;
  onToggle(componentId: string, on: boolean): void;
}) {
  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
      <Box mt="1" pt="3" borderTopWidth="1px" borderColor="glassBorder" onClick={(e) => e.stopPropagation()}>
        <Flex gap="2" wrap="wrap" mb="2" fontSize="xs" color="fg.subtle" fontFamily="mono">
          <Text>{feature.id}</Text>
          {feature.needs.length > 0 && <Text>· {t("needsLabel")}: {feature.needs.join(", ")}</Text>}
          {feature.restart && <Text>· {t("restartNeeded")}</Text>}
        </Flex>
        {feature.components.map((c) => {
          const want = wanted[c.id] ?? c.status === "on";
          const locked = c.status === "on" && !c.ours;
          return (
            <Flex key={c.id} align="center" gap="2.5" py="1">
              <Checkbox.Root size="sm" colorPalette="purple" checked={want} disabled={locked || !feature.removable && c.status === "on"}
                             onCheckedChange={(d) => onToggle(c.id, d.checked === true)}>
                <Checkbox.HiddenInput />
                <Checkbox.Control />
              </Checkbox.Root>
              <Badge size="xs" variant="subtle" colorPalette={kindColor[c.kind]} fontFamily="mono">{c.kind}</Badge>
              <Box flex="1" minW="0">
                <Text fontSize="xs" fontFamily="mono" truncate>{c.name}</Text>
                <Text fontSize="2xs" color="fg.subtle" truncate>
                  {c.detail}{locked ? ` · ${t("alreadyThere")}` : ""}
                </Text>
              </Box>
              <Box w="2" h="2" rounded="full" flexShrink={0} title={c.status}
                   bg={c.status === "on" ? "green.400" : "fg.subtle"}
                   boxShadow={c.status === "on" ? "0 0 6px rgba(74,222,128,0.8)" : undefined} />
            </Flex>
          );
        })}
      </Box>
    </motion.div>
  );
}

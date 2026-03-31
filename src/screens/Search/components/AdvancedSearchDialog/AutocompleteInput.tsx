import {useRef, useState} from 'react'
import {type TextInput, View} from 'react-native'
import {type AppBskyActorDefs} from '@atproto/api'
import {Trans, useLingui} from '@lingui/react/macro'

import {sanitizeDisplayName} from '#/lib/strings/display-names'
import {sanitizeHandle} from '#/lib/strings/handles'
import {useActorAutocompleteQuery} from '#/state/queries/actor-autocomplete'
import {UserAvatar} from '#/view/com/util/UserAvatar'
import {atoms as a, platform, useTheme, web} from '#/alf'
import {Button, ButtonIcon} from '#/components/Button'
import * as Dialog from '#/components/Dialog'
import * as TextField from '#/components/forms/TextField'
import {TimesLarge_Stroke2_Corner0_Rounded as XIcon} from '#/components/icons/Times'
import {ProfileBadges} from '#/components/ProfileBadges'
import {Text} from '#/components/Typography'

// A single-value text field that pops up a list of matching handles as the user
// types, inline below the input (like the composer mention typeahead). Selecting
// a result replaces the value and dismisses the list. Controlled so the value
// can be set programmatically on selection.
export function AutocompleteInput({
  label,
  value,
  placeholder,
  onChangeText,
  onSubmitEditing,
}: {
  label: string
  value: string
  placeholder?: string
  onChangeText: (text: string) => void
  onSubmitEditing?: () => void
}) {
  const t = useTheme()
  const {t: l} = useLingui()
  const inputRef = useRef<TextInput>(null)
  const [focused, setFocused] = useState(false)
  // Suppresses the dropdown right after a selection so it doesn't immediately
  // reopen with the just-chosen handle. Reset on the next manual keystroke.
  const [suppressed, setSuppressed] = useState(false)

  const {data: suggestions, isFetching} = useActorAutocompleteQuery(value, true)

  const showDropdown = focused && !suppressed && value.trim().length > 0

  return (
    <View style={[a.relative]}>
      <View style={[a.relative]}>
        <TextField.Root>
          <Dialog.Input
            inputRef={inputRef}
            label={label}
            value={value}
            placeholder={placeholder}
            keyboardAppearance={t.scheme}
            autoCorrect={false}
            autoComplete="off"
            autoCapitalize="none"
            style={[a.pr_2xl]}
            onChangeText={text => {
              setSuppressed(false)
              onChangeText(text)
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onSubmitEditing={onSubmitEditing}
          />
        </TextField.Root>

        {value.length > 0 && (
          <View
            style={[
              a.absolute,
              a.justify_center,
              {top: 0, bottom: 0, right: 8},
            ]}>
            <Button
              label={l`Clear`}
              onPress={() => {
                inputRef.current?.clear()
                onChangeText('')
              }}
              size="tiny"
              color="secondary"
              shape="round">
              <ButtonIcon icon={XIcon} />
            </Button>
          </View>
        )}
      </View>

      {showDropdown && (
        <View
          // On web, clicking a row would blur the input first - flipping
          // `focused` false and unmounting the dropdown before the row's press
          // registers. Preventing the default mousedown keeps focus on the
          // input so the press lands.
          {...web({
            onMouseDown: (e: React.MouseEvent) => e.preventDefault(),
          })}
          style={[
            a.mt_xs,
            a.border,
            a.rounded_sm,
            a.overflow_hidden,
            t.atoms.border_contrast_low,
            t.atoms.bg,
          ]}>
          {suggestions?.length ? (
            suggestions.slice(0, 6).map((item, index, arr) => (
              <ProfileRow
                key={item.did}
                profile={item}
                isLast={index === arr.length - 1}
                onSelect={() => {
                  setSuppressed(true)
                  onChangeText(item.handle)
                }}
              />
            ))
          ) : (
            <Text
              style={[
                a.text_sm,
                a.px_md,
                a.py_md,
                t.atoms.text_contrast_medium,
              ]}>
              {isFetching ? <Trans>Loading…</Trans> : <Trans>No results</Trans>}
            </Text>
          )}
        </View>
      )}
    </View>
  )
}

function ProfileRow({
  profile,
  isLast,
  onSelect,
}: {
  profile: AppBskyActorDefs.ProfileViewBasic
  isLast: boolean
  onSelect: () => void
}) {
  const t = useTheme()
  const {t: l} = useLingui()
  const displayName = sanitizeDisplayName(
    profile.displayName || sanitizeHandle(profile.handle),
  )

  return (
    <Button
      label={l`Select ${sanitizeHandle(profile.handle, '@')}`}
      onPress={onSelect}
      style={[a.w_full, !isLast && a.border_b, t.atoms.border_contrast_low]}>
      {({hovered, pressed}) => (
        <View
          style={[
            a.flex_1,
            a.flex_row,
            a.align_center,
            a.gap_sm,
            a.px_md,
            a.py_sm,
            (hovered || pressed) && t.atoms.bg_contrast_25,
          ]}>
          <UserAvatar
            avatar={profile.avatar ?? null}
            size={28}
            type={profile.associated?.labeler ? 'labeler' : 'user'}
          />
          <View style={[a.flex_1, platform({ios: a.flex_1})]}>
            <View style={[a.flex_row, a.align_center, a.gap_xs]}>
              <Text
                style={[a.text_sm, a.font_semi_bold, a.leading_snug]}
                emoji
                numberOfLines={1}>
                {displayName}
              </Text>
              <ProfileBadges profile={profile} size="sm" />
            </View>
            <Text
              style={[a.text_sm, t.atoms.text_contrast_medium]}
              numberOfLines={1}>
              {sanitizeHandle(profile.handle, '@')}
            </Text>
          </View>
        </View>
      )}
    </Button>
  )
}

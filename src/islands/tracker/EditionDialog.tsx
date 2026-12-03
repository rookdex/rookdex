import { type RefObject, useRef, useState } from "react"
import type { Translate } from "../../i18n"
import { EDITIONS, type Edition } from "../../model/edition"
import { Modal } from "./Modal"

interface Props {
	open: boolean
	/** The profile's saved edition; undefined checks nothing. */
	current: Edition | undefined
	/** A failed write's text (tracker.errors.storage); the dialog stays open while it shows. */
	error: string
	t: Translate
	/** Resolves true when the edition was saved; false leaves the dialog open on its error. */
	onSave: (edition: Edition) => Promise<boolean>
	onCancel: () => void
	/** The profile menu button. The nudge's button that may open this dialog is gone after Save. */
	returnTo: RefObject<HTMLElement | null>
	/** Runs after focus has gone back to `returnTo`, so it can move focus on. */
	onReturned?: () => void
	/** "en" on a non-English page: the edition names are product names (edition spec §6). */
	nameLang?: "en"
}

/** The parent passes a `key` that changes per opening, so the choice resets to the saved one. */
export function EditionDialog({
	open,
	current,
	error,
	t,
	onSave,
	onCancel,
	returnTo,
	onReturned,
	nameLang,
}: Props) {
	const [choice, setChoice] = useState<Edition | undefined>(current)
	const [missing, setMissing] = useState(false)
	const group = useRef<HTMLFieldSetElement>(null)
	// A failed Save puts focus on the checked radio, else the first (the radio-group convention):
	// the screen reader then reads the group name, the radio and the error through
	// aria-describedby, and says it again on a second failure.
	const focusRadio = () => {
		const radios = group.current
		;(
			radios?.querySelector<HTMLInputElement>("input:checked") ?? radios?.querySelector("input")
		)?.focus()
	}
	return (
		<Modal
			open={open}
			labelledBy="edition-title"
			onClose={onCancel}
			returnTo={returnTo}
			onReturned={onReturned}
		>
			<form
				onSubmit={async (event) => {
					event.preventDefault()
					// Save stays enabled: a disabled button would not say what is missing.
					if (!choice) {
						setMissing(true)
						focusRadio()
					} else if (!(await onSave(choice))) focusRadio()
				}}
			>
				<h2 id="edition-title">{t("edition.title")}</h2>
				<fieldset
					ref={group}
					className="edition-options"
					aria-labelledby="edition-title"
					aria-describedby={missing ? "edition-missing" : error ? "edition-error" : undefined}
				>
					{EDITIONS.map((edition) => (
						<label key={edition} className="edition-option">
							<input
								type="radio"
								name="edition"
								value={edition}
								checked={choice === edition}
								onChange={() => {
									setChoice(edition)
									setMissing(false)
								}}
							/>
							<span className="edition-name" lang={nameLang}>
								{t(`edition.${edition}`)}
							</span>
						</label>
					))}
				</fieldset>
				<p id="edition-missing" className="tracker-alert" role="alert">
					{missing ? t("edition.missing") : ""}
				</p>
				<p id="edition-error" className="tracker-alert" role="alert">
					{error}
				</p>
				<div className="actions">
					<button type="submit" className="primary">
						{t("profile.save")}
					</button>
					<button type="button" onClick={onCancel}>
						{t("profile.cancel")}
					</button>
				</div>
			</form>
		</Modal>
	)
}

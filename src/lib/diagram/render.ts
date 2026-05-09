import type { LayoutNode } from './layout';
import type { Theme } from './themes';

const CORNER_R = 8;
const TRACK_W = 2;

export function renderToSVG(layout: LayoutNode, theme: Theme): string {
	const padding = 20;
	const totalW = layout.width + padding * 2 + 40;
	const totalH = layout.height + padding * 2;

	let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}">`;

	// Defs for glow filter and arrowhead
	svg += `<defs>
		<filter id="active-glow" x="-20%" y="-20%" width="140%" height="140%">
			<feGaussianBlur stdDeviation="3" result="blur"/>
			<feFlood flood-color="${theme.activeGlow}" result="color"/>
			<feComposite in="color" in2="blur" operator="in" result="shadow"/>
			<feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/></feMerge>
		</filter>
		<marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
			<polygon points="0 0, 8 3, 0 6" fill="${theme.track}"/>
		</marker>
	</defs>`;

	// Entry track
	const entryY = padding + layout.height / 2;
	svg += `<line x1="0" y1="${entryY}" x2="${padding}" y2="${entryY}" stroke="${theme.track}" stroke-width="${TRACK_W}"/>`;

	// Render the layout
	svg += renderNode(layout, padding, padding, theme);

	// Exit track
	const exitX = padding + layout.width;
	svg += `<line x1="${exitX}" y1="${entryY}" x2="${exitX + 40}" y2="${entryY}" stroke="${theme.track}" stroke-width="${TRACK_W}"/>`;

	svg += '</svg>';
	return svg;
}

function renderNode(node: LayoutNode, offsetX: number, offsetY: number, theme: Theme): string {
	const x = node.x + offsetX;
	const y = node.y + offsetY;
	let svg = '';

	switch (node.type) {
		case 'box':
			svg += renderBox(x, y, node, theme);
			break;
		case 'diamond':
			svg += renderDiamond(x, y, node, theme);
			break;
		case 'container':
			svg += renderContainer(x, y, node, theme);
			break;
		case 'branch':
			svg += renderBranch(x, y, node, theme);
			break;
		case 'loop':
			svg += renderLoop(x, y, node, theme);
			break;
		case 'connector':
			if (node.children) {
				svg += renderConnectorGroup(x, y, node, theme);
			}
			break;
	}

	return svg;
}

function renderBox(x: number, y: number, node: LayoutNode, theme: Theme): string {
	const label = node.label || '';
	return `<g data-ast-id="${node.astNodeId}" role="img" aria-label="${escapeXml(label)}">
		<rect x="${x}" y="${y}" width="${node.width}" height="${node.height}" rx="${CORNER_R}" ry="${CORNER_R}" fill="${theme.nodeBackground}" stroke="${theme.nodeBorder}" stroke-width="1.5"/>
		<text x="${x + node.width / 2}" y="${y + node.height / 2 + 5}" text-anchor="middle" fill="${theme.nodeText}" font-size="13" font-family="monospace">${escapeXml(label)}</text>
	</g>`;
}

function renderDiamond(x: number, y: number, node: LayoutNode, theme: Theme): string {
	const cx = x + node.width / 2;
	const cy = y + node.height / 2;
	const r = node.width / 2;
	const points = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
	return `<g data-ast-id="${node.astNodeId}" role="img" aria-label="${escapeXml(node.label || '')}">
		<polygon points="${points}" fill="${theme.nodeBackground}" stroke="${theme.nodeBorder}" stroke-width="1.5"/>
		<text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="${theme.nodeText}" font-size="12" font-family="monospace">${escapeXml(node.label || '')}</text>
	</g>`;
}

function renderContainer(x: number, y: number, node: LayoutNode, theme: Theme): string {
	const dashArray = node.style?.strokeDasharray || '';
	const borderColor = node.groupNumber
		? theme.groupColors[(node.groupNumber - 1) % theme.groupColors.length]
		: theme.containerBorder;

	let svg = `<g data-ast-id="${node.astNodeId}" role="group" aria-label="${escapeXml(node.containerLabel || '')}">`;
	svg += `<rect x="${x}" y="${y}" width="${node.width}" height="${node.height}" rx="${CORNER_R}" ry="${CORNER_R}" fill="${theme.containerFill}" stroke="${borderColor}" stroke-width="1.5"${dashArray ? ` stroke-dasharray="${dashArray}"` : ''}/>`;

	if (node.containerLabel) {
		svg += `<text x="${x + 8}" y="${y + 14}" fill="${borderColor}" font-size="11" font-family="sans-serif">${escapeXml(node.containerLabel)}</text>`;
	}

	if (node.children) {
		for (const child of node.children) {
			svg += renderNode(
				child,
				x - node.children[0].x + (node.children[0].x - node.x),
				y - node.children[0].y + (node.children[0].y - node.y),
				theme
			);
		}
	}

	svg += '</g>';
	return svg;
}

function renderBranch(x: number, y: number, node: LayoutNode, theme: Theme): string {
	if (!node.children || node.children.length === 0) return '';

	let svg = `<g data-ast-id="${node.astNodeId}">`;

	const entryX = x;
	const exitX = x + node.width;
	const midY = y + node.height / 2;

	for (const branch of node.children) {
		const bx = branch.x + x;
		const by = branch.y + y;
		const branchMidY = by + branch.height / 2;

		// Entry curve
		svg += `<path d="M${entryX},${midY} C${entryX + 10},${midY} ${bx - 10},${branchMidY} ${bx},${branchMidY}" fill="none" stroke="${theme.track}" stroke-width="${TRACK_W}"/>`;

		// Render branch content
		svg += renderNode(branch, x, y, theme);

		// Exit curve
		const branchExitX = bx + branch.width;
		svg += `<path d="M${branchExitX},${branchMidY} C${branchExitX + 10},${branchMidY} ${exitX - 10},${midY} ${exitX},${midY}" fill="none" stroke="${theme.track}" stroke-width="${TRACK_W}"/>`;
	}

	svg += '</g>';
	return svg;
}

function renderLoop(x: number, y: number, node: LayoutNode, theme: Theme): string {
	if (!node.children || node.children.length === 0) return '';

	let svg = `<g data-ast-id="${node.astNodeId}">`;

	const child = node.children[0];
	const childX = child.x + x;
	const childY = child.y + y;
	const childMidY = childY + child.height / 2;

	// Entry to child
	svg += `<line x1="${x}" y1="${childMidY}" x2="${childX}" y2="${childMidY}" stroke="${theme.track}" stroke-width="${TRACK_W}"/>`;

	// Render child
	svg += renderNode(child, x, y, theme);

	// Child exit
	const childExitX = childX + child.width;
	svg += `<line x1="${childExitX}" y1="${childMidY}" x2="${x + node.width}" y2="${childMidY}" stroke="${theme.track}" stroke-width="${TRACK_W}"/>`;

	// Loop-back arrow
	const loopY = childY + child.height + 8;
	svg += `<path d="M${childExitX},${childMidY} Q${childExitX + 8},${childMidY} ${childExitX + 8},${loopY} L${childX - 8},${loopY} Q${childX - 8},${childMidY} ${childX},${childMidY}" fill="none" stroke="${theme.track}" stroke-width="${TRACK_W}" marker-end="url(#arrowhead)"/>`;

	// Label
	if (node.label) {
		svg += `<text x="${x + node.width / 2}" y="${loopY + 14}" text-anchor="middle" fill="${theme.nodeText}" font-size="10" font-family="sans-serif">${escapeXml(node.label)}</text>`;
	}

	svg += '</g>';
	return svg;
}

function renderConnectorGroup(x: number, y: number, node: LayoutNode, theme: Theme): string {
	if (!node.children) return '';

	let svg = '';
	const midY = y + node.height / 2;

	for (let i = 0; i < node.children.length; i++) {
		const child = node.children[i];
		svg += renderNode(child, x, y, theme);

		// Connect to next child with a line
		if (i < node.children.length - 1) {
			const next = node.children[i + 1];
			const endX = child.x + x + child.width;
			const startX = next.x + x;
			svg += `<line x1="${endX}" y1="${midY}" x2="${startX}" y2="${midY}" stroke="${theme.track}" stroke-width="${TRACK_W}"/>`;
		}
	}

	return svg;
}

function escapeXml(s: string): string {
	return s
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

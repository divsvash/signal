/** The visual language: blue outlines on white, and the primitives built from them. */
import * as THREE from 'three';

export const BLUE = 0x2a35a8;
export const LIGHT = 0x8b93d8;
export const PALE = 0xdfe2f7;
export const MID = 0xbcc3f4;
export const SOFT = 0xeef0ff;

export const lineMat = new THREE.LineBasicMaterial({ color: BLUE, transparent: true, opacity: 0.9 });
export const softMat = new THREE.LineBasicMaterial({ color: LIGHT, transparent: true, opacity: 0.85 });

/** Flat fill that sits just in front of its own outline, so edges never z-fight. */
export function face(hex) {
    return new THREE.MeshBasicMaterial({
        color: hex,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1
    });
}

export function addBox(parent, w, h, d, x, y, z, ry = 0, color = 0xffffff) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, face(color));
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat));
    parent.add(mesh);
    return mesh;
}

export function addCyl(parent, rTop, rBottom, h, x, y, z, segments = 14, color = 0xffffff) {
    const geo = new THREE.CylinderGeometry(rTop, rBottom, h, segments);
    const mesh = new THREE.Mesh(geo, face(color));
    mesh.position.set(x, y, z);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), lineMat));
    parent.add(mesh);
    return mesh;
}

export function addSlab(parent, w, d, x, z) {
    return addBox(parent, w, 0.16, d, x, -0.08, z, 0, SOFT);
}

/** A round strut between two points: the building block of the figure and the links. */
export function addLink(parent, from, to, radius = 0.09) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const geo = new THREE.CylinderGeometry(radius, radius, dir.length(), 8);
    const mesh = new THREE.Mesh(geo, face(0xffffff));
    mesh.position.copy(from).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), softMat));
    parent.add(mesh);
    return mesh;
}

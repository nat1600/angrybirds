const { Vector, SAT } = Matter;

class Base {
    static DAMAGE_FACTORS = {
        bird: 0.5,
        box: 0.002,
        wall: 0.2
    };

    constructor({ life, canCollide = true } = {}) {
        this.life = life;
        this.body = null;
        this.canCollide = canCollide;
    }

    update(entities = []) {
        if (!this.canCollide || !this.body) return;

        for (const entity of entities) {
            if (!this.shouldCollideWith(entity)) continue;

            if (SAT.collides(this.body, entity.body).collided) {
                const damage = this.calculateDamage(entity);
                this.applyDamage(damage);
            }
        }
    }

    shouldCollideWith(entity) {
        return entity?.body && entity.canCollide;
    }

    calculateDamage(entity) {
        const factor = Base.DAMAGE_FACTORS[entity.type] ?? 0;

        // Caso especial: paredes
        if (entity.type === "wall") {
            return Vector.magnitude(this.body.velocity) * factor;
        }

        // Momentum : (m1 * v1) - (m2 * v2)
        const extMomentum = Vector.mult(entity.body.velocity, entity.body.mass);
        const selfMomentum = Vector.mult(this.body.velocity, this.body.mass);
        const relativeMomentum = Vector.sub(extMomentum, selfMomentum);

        return Vector.magnitude(relativeMomentum) * factor;
    }

    applyDamage(amount) {
        this.life -= amount;

        // avoid negative values
        this.life = Math.max(0, this.life);
    }
}

export default Base;